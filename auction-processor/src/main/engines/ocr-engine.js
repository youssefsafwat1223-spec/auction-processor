const Tesseract = require('tesseract.js');
const vision = require('@google-cloud/vision');
const pdfParse = require('pdf-parse');
const fs = require('fs').promises;
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

class OCREngine {
  constructor() {
    this.tesseractWorker = null;
    this.googleVisionClient = null;
    this.useGoogleVision = process.env.GOOGLE_VISION_ENABLED === 'true';
    
    if (this.useGoogleVision && process.env.GOOGLE_VISION_API_KEY) {
      this.googleVisionClient = new vision.ImageAnnotatorClient({
        keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE || undefined,
        apiKey: process.env.GOOGLE_VISION_API_KEY || undefined
      });
    }
    
    this.initTesseract();
  }
  
  async initTesseract() {
    try {
      this.tesseractWorker = await Tesseract.createWorker({
        logger: m => console.log('Tesseract:', m)
      });
      
      await this.tesseractWorker.loadLanguage('eng+ara');
      await this.tesseractWorker.initialize('eng+ara');
      await this.tesseractWorker.setParameters({
        tessedit_pageseg_mode: Tesseract.PSM.AUTO,
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-/$.,: '
      });
      
      console.log('✅ Tesseract initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing Tesseract:', error);
    }
  }
  
  /**
   * استخراج النص من ملف (PDF أو صورة)
   */
  async extract(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    try {
      if (ext === '.pdf') {
        return await this.extractFromPDF(filePath);
      } else if (['.jpg', '.jpeg', '.png', '.tiff', '.bmp'].includes(ext)) {
        return await this.extractFromImage(filePath);
      } else {
        throw new Error(`نوع الملف غير مدعوم: ${ext}`);
      }
    } catch (error) {
      console.error('Error in OCR extraction:', error);
      throw error;
    }
  }
  
  /**
   * استخراج النص من PDF
   */
  async extractFromPDF(pdfPath) {
    try {
      const dataBuffer = await fs.readFile(pdfPath);
      const data = await pdfParse(dataBuffer);
      
      // إذا كان PDF يحتوي على نص قابل للتحديد
      if (data.text && data.text.trim().length > 100) {
        console.log('✅ Extracted text from searchable PDF');
        return this.cleanText(data.text);
      }
      
      // إذا كان PDF عبارة عن صور (scanned)
      console.log('⚠️ PDF is scanned, converting to images...');
      const images = await this.convertPDFToImages(pdfPath);
      
      let fullText = '';
      for (const imagePath of images) {
        const text = await this.extractFromImage(imagePath);
        fullText += text + '\n\n';
      }
      
      return this.cleanText(fullText);
      
    } catch (error) {
      console.error('Error extracting from PDF:', error);
      throw new Error('فشل في قراءة ملف PDF: ' + error.message);
    }
  }
  
  /**
   * استخراج النص من صورة
   */
  async extractFromImage(imagePath) {
    try {
      // محاولة Google Vision أولاً (إذا كان متاحاً)
      if (this.useGoogleVision && this.googleVisionClient) {
        try {
          console.log('🔍 Using Google Vision API...');
          const text = await this.extractWithGoogleVision(imagePath);
          if (text && text.length > 50) {
            console.log('✅ Google Vision successful');
            return text;
          }
        } catch (error) {
          console.warn('⚠️ Google Vision failed, falling back to Tesseract:', error.message);
        }
      }
      
      // استخدام Tesseract كبديل
      console.log('🔍 Using Tesseract OCR...');
      const text = await this.extractWithTesseract(imagePath);
      console.log('✅ Tesseract successful');
      return text;
      
    } catch (error) {
      console.error('Error extracting from image:', error);
      throw new Error('فشل في قراءة الصورة: ' + error.message);
    }
  }
  
  /**
   * استخدام Google Vision API
   */
  async extractWithGoogleVision(imagePath) {
    const [result] = await this.googleVisionClient.textDetection(imagePath);
    const detections = result.textAnnotations;
    
    if (!detections || detections.length === 0) {
      throw new Error('No text detected by Google Vision');
    }
    
    // أول عنصر يحتوي على كل النص
    return this.cleanText(detections[0].description);
  }
  
  /**
   * استخدام Tesseract
   */
  async extractWithTesseract(imagePath) {
    if (!this.tesseractWorker) {
      await this.initTesseract();
    }
    
    const { data: { text } } = await this.tesseractWorker.recognize(imagePath);
    return this.cleanText(text);
  }
  
  /**
   * تحويل PDF إلى صور (يحتاج pdf2pic أو pdftoppm)
   */
  async convertPDFToImages(pdfPath) {
    // هنا تحتاج مكتبة إضافية مثل pdf2pic
    // للتبسيط، سنرجع قائمة فارغة
    // في الواقع يجب استخدام:
    // const pdf2pic = require('pdf2pic');
    // const converter = pdf2pic.fromPath(pdfPath, { density: 300 });
    // return await converter.bulk(-1);
    
    console.warn('⚠️ PDF to image conversion not implemented yet');
    return [];
  }
  
  /**
   * تنظيف النص
   */
  cleanText(text) {
    if (!text) return '';
    
    return text
      .replace(/\r\n/g, '\n')  // توحيد line breaks
      .replace(/\n{3,}/g, '\n\n')  // إزالة الأسطر الفارغة الزائدة
      .replace(/\s{2,}/g, ' ')  // إزالة المسافات المتعددة
      .trim();
  }
  
  /**
   * استخراج VIN من النص
   */
  extractVIN(text) {
    // VIN format: 17 characters (no I, O, Q)
    const vinPattern = /\b[A-HJ-NPR-Z0-9]{17}\b/g;
    const matches = text.match(vinPattern);
    
    if (!matches || matches.length === 0) {
      return null;
    }
    
    // إذا وُجد أكثر من VIN، نأخذ الأول
    return matches[0];
  }
  
  /**
   * استخراج التواريخ من النص
   */
  extractDates(text) {
    const dates = [];
    
    // أنماط التواريخ المختلفة
    const patterns = [
      /\d{1,2}\/\d{1,2}\/\d{4}/g,  // MM/DD/YYYY
      /\d{4}-\d{2}-\d{2}/g,         // YYYY-MM-DD
      /\d{1,2}-\d{1,2}-\d{4}/g      // DD-MM-YYYY
    ];
    
    patterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        dates.push(...matches);
      }
    });
    
    return dates;
  }
  
  /**
   * استخراج الأسعار من النص
   */
  extractPrices(text) {
    const prices = [];
    
    // أنماط الأسعار: $1,234.56 أو 1234.56
    const pattern = /\$?\s*\d{1,3}(,\d{3})*(\.\d{2})?/g;
    const matches = text.match(pattern);
    
    if (matches) {
      matches.forEach(match => {
        const cleanPrice = match.replace(/[$,\s]/g, '');
        const price = parseFloat(cleanPrice);
        if (!isNaN(price) && price > 0) {
          prices.push(price);
        }
      });
    }
    
    return prices;
  }
  
  /**
   * استخراج رقم Lot
   */
  extractLotNumber(text) {
    // أنماط رقم Lot المختلفة
    const patterns = [
      /Lot\s*#?\s*:?\s*(\d{8})/i,
      /Lot\s*Number\s*:?\s*(\d{8})/i,
      /LOT:\s*(\d{8})/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return null;
  }
  
  /**
   * تحديد بيت المزاد
   */
  detectAuctionHouse(text) {
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('copart')) {
      return 'Copart';
    } else if (lowerText.includes('iaai') || lowerText.includes('insurance auto auctions')) {
      return 'IAAI';
    }
    
    return null;
  }
  
  /**
   * إغلاق المحرك
   */
  async close() {
    if (this.tesseractWorker) {
      await this.tesseractWorker.terminate();
    }
  }
}

module.exports = OCREngine;