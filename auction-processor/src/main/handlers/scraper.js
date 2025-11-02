const puppeteer = require('puppeteer');
const axios = require('axios');
const config = require('../../../config/apis.config');

class Scraper {
  constructor() {
    this.browser = null;
    this.rateLimitDelay = config.scraping.rateLimit;
  }

  /**
   * جلب بيانات المزاد بناءً على VIN
   */
  async scrapeAuctionData(vin, auctionHouse) {
    if (!auctionHouse) {
      // محاولة تخمين المزاد
      console.log('محاولة البحث في كلا المزادين...');
      
      try {
        return await this.scrapeCopart(vin);
      } catch (error) {
        console.log('لم يتم العثور في Copart، محاولة IAAI...');
        return await this.scrapeIAAI(vin);
      }
    }

    if (auctionHouse.toLowerCase() === 'copart') {
      return await this.scrapeCopart(vin);
    } else if (auctionHouse.toLowerCase() === 'iaai') {
      return await this.scrapeIAAI(vin);
    } else {
      throw new Error(`مزاد غير مدعوم: ${auctionHouse}`);
    }
  }

  /**
   * جلب بيانات من Copart
   */
  async scrapeCopart(vin) {
    console.log('البحث في Copart عن:', vin);

    try {
      // محاولة 1: API غير رسمي
      const apiData = await this.tryCopartAPI(vin);
      if (apiData) return apiData;

      // محاولة 2: Web Scraping
      return await this.scrapeCopartWeb(vin);

    } catch (error) {
      console.error('خطأ في جلب بيانات Copart:', error.message);
      return this.getEmptyAuctionData();
    }
  }

  /**
   * محاولة استخدام Copart API الداخلي
   */
  async tryCopartAPI(vin) {
    try {
      await this.delay(this.rateLimitDelay);

      const response = await axios.post(
        config.scraping.copart.apiUrl,
        {
          query: vin,
          searchCriteria: {
            query: [vin]
          }
        },
        {
          headers: {
            'User-Agent': config.scraping.userAgent,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          timeout: config.scraping.timeout
        }
      );

      const data = response.data?.data?.results?.content;
      if (!data || data.length === 0) return null;

      const lot = data[0];
      return this.parseCopartData(lot);

    } catch (error) {
      console.warn('Copart API فشل:', error.message);
      return null;
    }
  }

  /**
   * Web Scraping من Copart
   */
  async scrapeCopartWeb(vin) {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      await page.setUserAgent(config.scraping.userAgent);
      
      // البحث
      const searchUrl = `${config.scraping.copart.searchUrl}?free=true&query=${vin}`;
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });

      // انتظار النتائج
      await page.waitForSelector('.lot-details, .no-results', { timeout: 10000 });

      // التحقق من وجود نتائج
      const noResults = await page.$('.no-results');
      if (noResults) {
        throw new Error('لم يتم العثور على نتائج');
      }

      // استخراج البيانات
      const lotData = await page.evaluate(() => {
        const extractText = (selector) => {
          const el = document.querySelector(selector);
          return el ? el.textContent.trim() : null;
        };

        const extractImages = () => {
          const imgs = document.querySelectorAll('.lot-image img, .thumbnail-image img');
          return Array.from(imgs).map(img => img.src).filter(src => src && !src.includes('placeholder'));
        };

        return {
          lotNumber: extractText('.lot-number, [data-uname="lotnumber"]'),
          saleDate: extractText('.sale-date, [data-uname="saledate"]'),
          odometer: extractText('.odometer, [data-uname="odometer"]'),
          primaryDamage: extractText('.damage-type, [data-uname="lotdetailsdamagetype"]'),
          secondaryDamage: extractText('.secondary-damage'),
          estimatedValue: extractText('.estimate, [data-uname="lowestimate"]'),
          actualValue: extractText('.current-bid, .sold-price'),
          grade: extractText('.grade, [data-uname="lotdetailsgrade"]'),
          keys: extractText('.keys'),
          location: extractText('.location, .lot-location'),
          images: extractImages()
        };
      });

      await page.close();
      return this.normalizeAuctionData(lotData, 'Copart');

    } catch (error) {
      await page.close();
      throw error;
    }
  }

  /**
   * تحليل بيانات Copart من API
   */
  parseCopartData(lot) {
    return {
      lotNumber: lot.lotNumber || lot.ln,
      saleDate: lot.saleDate || lot.sad,
      odometer: lot.odometer || lot.orr,
      odometerUnit: 'miles',
      primaryDamage: lot.dd || lot.damageDescription,
      secondaryDamage: lot.sdd,
      estimatedValue: lot.la || lot.lotValue,
      actualValue: lot.dynamicLotDetails?.currentBid,
      grade: lot.dynamicLotDetails?.saleStatus,
      keys: lot.hasKeys ? 'Yes' : 'No',
      location: `${lot.yn}, ${lot.lcy}`,
      images: lot.tims?.map(img => img.furl) || [],
      auctionHouse: 'Copart',
      url: `https://www.copart.com/lot/${lot.lotNumber}`
    };
  }

  /**
   * جلب بيانات من IAAI
   */
  async scrapeIAAI(vin) {
    console.log('البحث في IAAI عن:', vin);

    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      await page.setUserAgent(config.scraping.userAgent);
      
      const searchUrl = `${config.scraping.iaai.searchUrl}?keyword=${vin}`;
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: 30000 });

      await page.waitForSelector('.vehicle-card, .no-results', { timeout: 10000 });

      const noResults = await page.$('.no-results');
      if (noResults) {
        throw new Error('لم يتم العثور على نتائج في IAAI');
      }

      const lotData = await page.evaluate(() => {
        const card = document.querySelector('.vehicle-card');
        if (!card) return null;

        const extractText = (selector) => {
          const el = card.querySelector(selector);
          return el ? el.textContent.trim() : null;
        };

        const extractImages = () => {
          const imgs = card.querySelectorAll('img');
          return Array.from(imgs).map(img => img.src);
        };

        return {
          stockNumber: extractText('.stock-number, .stock'),
          saleDate: extractText('.sale-date'),
          odometer: extractText('.odometer'),
          primaryDamage: extractText('.damage'),
          grade: extractText('.grade, .loss-type'),
          location: extractText('.location'),
          images: extractImages()
        };
      });

      await page.close();
      
      if (!lotData) {
        throw new Error('فشل استخراج بيانات IAAI');
      }

      return this.normalizeAuctionData(lotData, 'IAAI');

    } catch (error) {
      await page.close();
      console.error('خطأ في جلب بيانات IAAI:', error.message);
      return this.getEmptyAuctionData();
    }
  }

  /**
   * تطبيع بيانات المزاد
   */
  normalizeAuctionData(data, auctionHouse) {
    return {
      auctionHouse,
      lotNumber: data.lotNumber || data.stockNumber,
      saleDate: this.parseDate(data.saleDate),
      odometer: this.parseOdometer(data.odometer),
      odometerUnit: data.odometerUnit || 'miles',
      primaryDamage: data.primaryDamage,
      secondaryDamage: data.secondaryDamage,
      estimatedValue: this.parsePrice(data.estimatedValue),
      actualValue: this.parsePrice(data.actualValue),
      grade: data.grade,
      keys: data.keys,
      location: data.location,
      images: data.images || [],
      url: data.url
    };
  }

  /**
   * بيانات فارغة (fallback)
   */
  getEmptyAuctionData() {
    return {
      auctionHouse: null,
      lotNumber: null,
      saleDate: null,
      odometer: null,
      odometerUnit: 'miles',
      primaryDamage: null,
      secondaryDamage: null,
      estimatedValue: null,
      actualValue: null,
      grade: null,
      keys: null,
      location: null,
      images: [],
      url: null
    };
  }

  /**
   * الحصول على instance من المتصفح
   */
  async getBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu'
        ]
      });
    }
    return this.browser;
  }

  /**
   * تأخير (rate limiting)
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * تحليل التاريخ
   */
  parseDate(dateStr) {
    if (!dateStr) return null;
    
    try {
      const date = new Date(dateStr);
      if (isNaN(date)) return null;
      
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const year = date.getFullYear();
      
      return `${month}/${day}/${year}`;
    } catch {
      return null;
    }
  }

  /**
   * تحليل عداد المسافة
   */
  parseOdometer(odometerStr) {
    if (!odometerStr) return null;
    
    const match = odometerStr.match(/(\d{1,3}(?:,\d{3})*)/);
    return match ? parseInt(match[1].replace(/,/g, '')) : null;
  }

  /**
   * تحليل السعر
   */
  parsePrice(priceStr) {
    if (!priceStr) return null;
    
    const match = priceStr.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/);
    return match ? parseFloat(match[1].replace(/,/g, '')) : null;
  }

  /**
   * إغلاق المتصفح
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

module.exports = Scraper;