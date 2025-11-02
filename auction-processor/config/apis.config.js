require('dotenv').config();

/**
 * تكوين شامل لجميع الـAPIs والخدمات المستخدمة
 */
module.exports = {
  // ============ NHTSA VIN Decoder ============
  nhtsa: {
    baseUrl: process.env.NHTSA_API_URL || 'https://vpic.nhtsa.dot.gov/api/vehicles',
    timeout: 10000,
    endpoints: {
      decodeVin: '/DecodeVin/{vin}?format=json',
      decodeVinExtended: '/DecodeVinExtended/{vin}?format=json',
      decodeVinValues: '/DecodeVinValues/{vin}?format=json'
    }
  },

  // ============ Google Vision API ============
  vision: {
    provider: process.env.OCR_PROVIDER || 'tesseract',
    apiKey: process.env.GOOGLE_VISION_API_KEY,
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    languages: (process.env.OCR_LANGUAGES || 'eng,ara').split(','),
    features: [
      { type: 'TEXT_DETECTION' },
      { type: 'DOCUMENT_TEXT_DETECTION' }
    ],
    imageContext: {
      languageHints: ['en', 'ar']
    }
  },

  // ============ Tesseract OCR (محلي) ============
  tesseract: {
    lang: 'eng+ara',
    oem: 1, // LSTM neural net
    psm: 3, // Fully automatic page segmentation
    tessedit_char_whitelist: 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789-/',
  },

  // ============ Anthropic Claude API ============
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
    maxTokens: 2048,
    temperature: 0.1, // دقة عالية
    timeout: 30000
  },

  // ============ OpenAI API (بديل) ============
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    maxTokens: 2048,
    temperature: 0.1,
    timeout: 30000
  },

  // ============ Web Scraping ============
  scraping: {
    userAgent: process.env.SCRAPING_USER_AGENT || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    rateLimit: parseInt(process.env.SCRAPING_RATE_LIMIT) || 2000,
    timeout: parseInt(process.env.SCRAPING_TIMEOUT) || 30000,
    retries: parseInt(process.env.SCRAPING_RETRIES) || 3,
    
    copart: {
      baseUrl: 'https://www.copart.com',
      searchUrl: 'https://www.copart.com/lotSearchResults/',
      apiUrl: 'https://www.copart.com/public/data/search'
    },
    
    iaai: {
      baseUrl: 'https://www.iaai.com',
      searchUrl: 'https://www.iaai.com/search',
      apiUrl: 'https://www.iaai.com/api/search'
    }
  },

  // ============ Excel Configuration ============
  excel: {
    templatePath: process.env.TEMPLATE_PATH || './assets/Template.xlsx',
    outputDir: process.env.OUTPUT_DIR || './exports',
    includeImages: process.env.INCLUDE_IMAGES === 'true',
    maxImagesPerVehicle: parseInt(process.env.MAX_IMAGES_PER_VEHICLE) || 20,
    
    sheets: {
      template: 'Template',
      vehicleData: 'VehData'
    },
    
    // خريطة الحقول (Row Numbers في Template)
    fieldMapping: {
      hsCode: 'B2',
      additionalDescription: 'B3',
      countryOfOriginCode: 'B4',
      invoiceNumber: 'B5',
      itemCondition: 'B6',
      cooCertOriginal: 'B7',
      containerNumber: 'B8',
      brand: 'B9',
      model: 'B10',
      type: 'B11',
      modelYear: 'B12',
      manufacturingYear: 'B13',
      engineCapacity: 'B14',
      cylinders: 'B15',
      fuelType: 'B16',
      gearboxType: 'B17',
      weight: 'B18',
      allowedCargoWeight: 'B19',
      allowedPassengers: 'B20',
      color1: 'B21',
      color2: 'B22',
      color3: 'B23',
      manufacturingCountry: 'B24',
      importedFrom: 'B25',
      dateOfImport: 'B26',
      chassisNumber: 'B27',
      engineNumber: 'B28',
      currency: 'B29',
      itemValue: 'B30',
      freight: 'B31',
      insurance: 'B32',
      stockType: 'B33',
      isVehicle: 'B34'
    }
  },

  // ============ Validation Settings ============
  validation: {
    strictMode: process.env.VALIDATION_STRICT_MODE === 'true',
    autoSuggest: process.env.VALIDATION_AUTO_SUGGEST === 'true',
    minConfidence: parseFloat(process.env.VALIDATION_MIN_CONFIDENCE) || 0.85,
    
    vinPattern: /^[A-HJ-NPR-Z0-9]{17}$/,
    
    dateFormats: {
      input: ['MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'],
      output: 'DD/MM/YYYY'
    }
  },

  // ============ Cache Settings ============
  cache: {
    enabled: process.env.CACHE_ENABLED === 'true',
    ttl: parseInt(process.env.CACHE_TTL) || 86400, // 24 hours
    dir: process.env.CACHE_DIR || './cache'
  },

  // ============ Application Settings ============
  app: {
    environment: process.env.APP_ENVIRONMENT || 'development',
    logLevel: process.env.LOG_LEVEL || 'info',
    maxConcurrentProcesses: parseInt(process.env.MAX_CONCURRENT_PROCESSES) || 3
  }
};