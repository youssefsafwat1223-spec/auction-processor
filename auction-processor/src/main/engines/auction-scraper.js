const puppeteer = require('puppeteer');
const axios = require('axios');

class AuctionScraper {
  constructor() {
    this.browser = null;
    this.userAgent = process.env.SCRAPING_USER_AGENT || 
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    this.rateLimit = parseInt(process.env.SCRAPING_RATE_LIMIT) || 3000;
    this.timeout = parseInt(process.env.SCRAPING_TIMEOUT) || 30000;
    this.maxRetries = parseInt(process.env.SCRAPING_MAX_RETRIES) || 3;
    this.headless = process.env.SCRAPING_HEADLESS !== 'false';
  }
  
  /**
   * جلب بيانات المزاد
   * 
   * @param {string} vin - رقم VIN
   * @param {string} auctionHouse - 'Copart' أو 'IAAI'
   * @returns {Object} بيانات المزاد
   * 
   * ملاحظة: لا يوجد API رسمي عام لـCopart/IAAI
   * نستخدم Web Scraping القانوني للبيانات العامة
   */
  async scrape(vin, auctionHouse) {
    if (!auctionHouse) {
      // محاولة تحديد بيت المزاد تلقائياً
      auctionHouse = await this.detectAuctionHouse(vin);
    }
    
    console.log(`🔍 Searching ${auctionHouse} for VIN: ${vin}`);
    
    try {
      if (auctionHouse === 'Copart') {
        return await this.scrapeCopart(vin);
      } else if (auctionHouse === 'IAAI') {
        return await this.scrapeIAAI(vin);
      } else {
        throw new Error('بيت مزاد غير معروف: ' + auctionHouse);
      }
    } catch (error) {
      console.error(`❌ Error scraping ${auctionHouse}:`, error.message);
      return {
        success: false,
        error: error.message,
        auctionHouse
      };
    }
  }
  
  /**
   * جلب بيانات من Copart
   * 
   * الموقع: https://www.copart.com
   * طريقة البحث: البحث بـVIN في الموقع العام
   */
  async scrapeCopart(vin) {
    await this.initBrowser();
    const page = await this.browser.newPage();
    
    try {
      await page.setUserAgent(this.userAgent);
      await page.setViewport({ width: 1920, height: 1080 });
      
      // البحث بالـVIN
      const searchUrl = `https://www.copart.com/lotSearchResults/?free=true&query=${vin}`;
      console.log('📄 Loading Copart search page...');
      
      await page.goto(searchUrl, { 
        waitUntil: 'networkidle2',
        timeout: this.timeout 
      });
      
      // انتظار تحميل النتائج
      await page.waitForSelector('.lot-details, .no-results-message', { 
        timeout: 10000 
      });
      
      // التحقق من وجود نتائج
      const noResults = await page.$('.no-results-message');
      if (noResults) {
        console.log('⚠️ No results found on Copart');
        return { success: false, error: 'لم يتم العثور على نتائج', images: [] };
      }
      
      // استخراج البيانات
      const data = await page.evaluate(() => {
        const lotCard = document.querySelector('.lot-details') || 
                       document.querySelector('[data-uname="lotsearchresultslotimage"]');
        
        if (!lotCard) return null;
        
        // استخراج معلومات السيارة
        const lotNumber = lotCard.querySelector('[data-uname="lotsearchresultslot"]')?.textContent?.trim();
        const lotTitle = lotCard.querySelector('.lot-title')?.textContent?.trim();
        const damage = lotCard.querySelector('[data-uname="lotsearchresultsdamagedescription"]')?.textContent?.trim();
        const odometer = lotCard.querySelector('[data-uname="lotsearchresultsodometer"]')?.textContent?.trim();
        const location = lotCard.querySelector('[data-uname="lotsearchresultslocation"]')?.textContent?.trim();
        const saleDate = lotCard.querySelector('[data-uname="lotsearchresultssaledate"]')?.textContent?.trim();
        const estimatedValue = lotCard.querySelector('.lot-estimated-value')?.textContent?.trim();
        const currentBid = lotCard.querySelector('.lot-current-bid')?.textContent?.trim();
        
        // استخراج الصور
        const images = [];
        const imageElements = lotCard.querySelectorAll('img[src*="copart"]');
        imageElements.forEach(img => {
          let src = img.src || img.dataset.src;
          if (src && !src.includes('placeholder')) {
            // تحويل الصورة المصغرة إلى عالية الدقة
            src = src.replace('/thumb/', '/full/').replace('_thb.jpg', '_full.jpg');
            images.push(src);
          }
        });
        
        // رابط الـLot
        const lotLink = lotCard.querySelector('a[href*="/lot/"]')?.href;
        
        return {
          lotNumber,
          lotTitle,
          damage,
          odometer,
          location,
          saleDate,
          estimatedValue,
          currentBid,
          images,
          lotLink
        };
      });
      
      if (!data) {
        throw new Error('فشل في استخراج البيانات من Copart');
      }
      
      // إذا وُجد رابط Lot، نفتحه للحصول على تفاصيل أكثر
      if (data.lotLink) {
        console.log('📄 Loading lot details page...');
        await page.goto(data.lotLink, { 
          waitUntil: 'networkidle2',
          timeout: this.timeout 
        });
        
        // الانتظار لتحميل الصور
        await page.waitForSelector('.lot-image-viewer, .image-gallery', { timeout: 5000 }).catch(() => {});
        
        // استخراج جميع الصور عالية الدقة
        const detailImages = await page.evaluate(() => {
          const images = [];
          
          // من الـGallery
          const galleryImages = document.querySelectorAll('.image-gallery img, .lot-image-viewer img');
          galleryImages.forEach(img => {
            let src = img.src || img.dataset.src || img.dataset.original;
            if (src && !src.includes('placeholder') && !images.includes(src)) {
              src = src.replace('/thumb/', '/full/').replace('_thb.jpg', '_full.jpg');
              images.push(src);
            }
          });
          
          return images;
        });
        
        if (detailImages.length > 0) {
          data.images = detailImages;
        }
        
        // استخراج معلومات إضافية
        const additionalInfo = await page.evaluate(() => {
          return {
            color: document.querySelector('[data-uname="lotdetailcolorvalue"]')?.textContent?.trim(),
            keys: document.querySelector('[data-uname="lotdetailkeysvalue"]')?.textContent?.trim(),
            titleCode: document.querySelector('[data-uname="lotdetailtitlecodevalue"]')?.textContent?.trim(),
            highlights: document.querySelector('[data-uname="lotdetailhighlightsvalue"]')?.textContent?.trim(),
            retailValue: document.querySelector('[data-uname="lotdetailretailvalue"]')?.textContent?.trim()
          };
        });
        
        Object.assign(data, additionalInfo);
      }
      
      console.log('✅ Copart data extracted successfully');
      console.log(`📸 Found ${data.images.length} images`);
      
      await page.close();
      return {
        success: true,
        auctionHouse: 'Copart',
        ...data
      };
      
    } catch (error) {
      await page.close();
      throw error;
    }
  }
  
  /**
   * جلب بيانات من IAAI
   * 
   * الموقع: https://www.iaai.com
   */
  async scrapeIAAI(vin) {
    await this.initBrowser();
    const page = await this.browser.newPage();
    
    try {
      await page.setUserAgent(this.userAgent);
      await page.setViewport({ width: 1920, height: 1080 });
      
      // البحث بالـVIN
      const searchUrl = `https://www.iaai.com/search?keyword=${vin}`;
      console.log('📄 Loading IAAI search page...');
      
      await page.goto(searchUrl, { 
        waitUntil: 'networkidle2',
        timeout: this.timeout 
      });
      
      // انتظار تحميل النتائج
      await page.waitForSelector('.vehicle-card, .no-results', { timeout: 10000 });
      
      // التحقق من وجود نتائج
      const noResults = await page.$('.no-results');
      if (noResults) {
        console.log('⚠️ No results found on IAAI');
        return { success: false, error: 'لم يتم العثور على نتائج', images: [] };
      }
      
      // استخراج البيانات
      const data = await page.evaluate(() => {
        const card = document.querySelector('.vehicle-card');
        if (!card) return null;
        
        return {
          stockNumber: card.querySelector('.stock-number')?.textContent?.trim(),
          vehicleName: card.querySelector('.vehicle-name')?.textContent?.trim(),
          odometer: card.querySelector('.odometer')?.textContent?.trim(),
          grade: card.querySelector('.grade')?.textContent?.trim(),
          damage: card.querySelector('.damage')?.textContent?.trim(),
          saleDate: card.querySelector('.sale-date')?.textContent?.trim(),
          location: card.querySelector('.location')?.textContent?.trim(),
          images: Array.from(card.querySelectorAll('img'))
            .map(img => img.src)
            .filter(src => src && !src.includes('placeholder')),
          detailsLink: card.querySelector('a')?.href
        };
      });
      
      if (!data) {
        throw new Error('فشل في استخراج البيانات من IAAI');
      }
      
      // فتح صفحة التفاصيل للحصول على صور أكثر
      if (data.detailsLink) {
        console.log('📄 Loading IAAI lot details...');
        await page.goto(data.detailsLink, { 
          waitUntil: 'networkidle2',
          timeout: this.timeout 
        });
        
        await page.waitForSelector('.image-gallery, .vehicle-images', { timeout: 5000 }).catch(() => {});
        
        const detailImages = await page.evaluate(() => {
          return Array.from(document.querySelectorAll('.image-gallery img, .vehicle-images img'))
            .map(img => img.src || img.dataset.src)
            .filter(src => src && !src.includes('placeholder'));
        });
        
        if (detailImages.length > 0) {
          data.images = detailImages;
        }
      }
      
      console.log('✅ IAAI data extracted successfully');
      console.log(`📸 Found ${data.images.length} images`);
      
      await page.close();
      return {
        success: true,
        auctionHouse: 'IAAI',
        ...data
      };
      
    } catch (error) {
      await page.close();
      throw error;
    }
  }
  
  /**
   * محاولة تحديد بيت المزاد من VIN
   */
  async detectAuctionHouse(vin) {
    // نجرب كلاهما ونرجع الأول الذي يعطي نتائج
    try {
      const copartResult = await this.quickCheckCopart(vin);
      if (copartResult) return 'Copart';
      
      const iaaiResult = await this.quickCheckIAAI(vin);
      if (iaaiResult) return 'IAAI';
      
    } catch (error) {
      console.warn('Could not auto-detect auction house:', error.message);
    }
    
    return 'Copart'; // افتراضي
  }
  
  /**
   * فحص سريع لـCopart
   */
  async quickCheckCopart(vin) {
    try {
      const response = await axios.get(
        `https://www.copart.com/public/data/search/solr/lotmodel`,
        {
          params: { query: vin },
          timeout: 5000,
          headers: { 'User-Agent': this.userAgent }
        }
      );
      
      return response.data?.data?.totalElements > 0;
    } catch (error) {
      return false;
    }
  }
  
  /**
   * فحص سريع لـIAAI
   */
  async quickCheckIAAI(vin) {
    try {
      const response = await axios.get(
        `https://www.iaai.com/Search/SearchResults`,
        {
          params: { keyword: vin },
          timeout: 5000,
          headers: { 'User-Agent': this.userAgent }
        }
      );
      
      return response.data?.includes('vehicle-card');
    } catch (error) {
      return false;
    }
  }
  
  /**
   * تنزيل الصور
   */
  async downloadImages(imageUrls, outputDir) {
    const downloadedPaths = [];
    
    for (let i = 0; i < imageUrls.length; i++) {
      try {
        const response = await axios.get(imageUrls[i], {
          responseType: 'arraybuffer',
          timeout: 10000,
          headers: { 'User-Agent': this.userAgent }
        });
        
        const outputPath = `${outputDir}/image_${i + 1}.jpg`;
        await require('fs').promises.writeFile(outputPath, response.data);
        downloadedPaths.push(outputPath);
        
        console.log(`✅ Downloaded image ${i + 1}/${imageUrls.length}`);
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, this.rateLimit));
        
      } catch (error) {
        console.error(`Failed to download image ${i + 1}:`, error.message);
      }
    }
    
    return downloadedPaths;
  }
  
  /**
   * تهيئة المتصفح
   */
  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: this.headless,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu'
        ]
      });
      
      console.log('✅ Browser initialized');
    }
  }
  
  /**
   * إغلاق المتصفح
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      console.log('✅ Browser closed');
    }
  }
}

module.exports = AuctionScraper;