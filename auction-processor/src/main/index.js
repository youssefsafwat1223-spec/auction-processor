const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

// Import handlers
const FileHandler = require('./handlers/file-handler');
const OCREngine = require('./engines/ocr-engine');
const VINDecoder = require('./engines/vin-decoder');
const AuctionScraper = require('./engines/auction-scraper');
const ExcelWriter = require('./engines/excel-writer');
const ReportGenerator = require('./engines/report-generator');
const TemplateParser = require('./engines/template-parser');
const DataNormalizer = require('./engines/data-normalizer');
const ValidationEngine = require('./engines/validation-engine');
const AIClient = require('./engines/ai-client');

let mainWindow;
let processors = {};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, '../../assets/icon.png'),
    title: 'AuctionProcessor - معالج فواتير المزادات',
    backgroundColor: '#f3f4f6'
  });

  // Load app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // Initialize processors
  initializeProcessors();
}

async function initializeProcessors() {
  try {
    processors.fileHandler = new FileHandler();
    processors.templateParser = new TemplateParser();
    processors.ocrEngine = new OCREngine();
    processors.vinDecoder = new VINDecoder();
    processors.auctionScraper = new AuctionScraper();
    processors.excelWriter = new ExcelWriter();
    processors.reportGenerator = new ReportGenerator();
    processors.dataNormalizer = new DataNormalizer();
    processors.aiClient = new AIClient();
    
    // Load template
    const templatePath = path.join(__dirname, '../../assets/Template.xlsx');
    const templateData = await processors.templateParser.parse(templatePath);
    processors.validationEngine = new ValidationEngine(templateData);
    
    console.log('✅ All processors initialized successfully');
    mainWindow.webContents.send('app-ready', { success: true });
  } catch (error) {
    console.error('❌ Error initializing processors:', error);
    mainWindow.webContents.send('app-error', { 
      error: 'فشل في تحميل المعالجات الأساسية',
      details: error.message 
    });
  }
}

// ============================================
// IPC Handlers - معالجات الاتصال مع الواجهة
// ============================================

// 1. رفع ملفات
ipcMain.handle('upload-files', async (event, filePaths) => {
  try {
    const files = await processors.fileHandler.processFiles(filePaths);
    return { success: true, files };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 2. معالجة فاتورة واحدة
ipcMain.handle('process-invoice', async (event, fileData) => {
  try {
    // Step 1: OCR
    event.sender.send('processing-status', { 
      step: 'ocr', 
      message: 'جاري قراءة النص من الفاتورة...' 
    });
    
    const ocrText = await processors.ocrEngine.extract(fileData.path);
    
    // Step 2: AI Extraction
    event.sender.send('processing-status', { 
      step: 'ai', 
      message: 'جاري تحليل البيانات بالذكاء الاصطناعي...' 
    });
    
    const extractedData = await processors.aiClient.extractInvoiceData(ocrText);
    
    // Step 3: VIN Decoding
    if (extractedData.vin) {
      event.sender.send('processing-status', { 
        step: 'vin', 
        message: `جاري فك تشفير VIN: ${extractedData.vin}...` 
      });
      
      const vinData = await processors.vinDecoder.decode(extractedData.vin);
      Object.assign(extractedData, vinData);
    }
    
    // Step 4: Auction Data Scraping
    if (extractedData.vin && extractedData.auctionHouse) {
      event.sender.send('processing-status', { 
        step: 'auction', 
        message: 'جاري جلب بيانات المزاد والصور...' 
      });
      
      const auctionData = await processors.auctionScraper.scrape(
        extractedData.vin,
        extractedData.auctionHouse
      );
      Object.assign(extractedData, auctionData);
    }
    
    // Step 5: Data Normalization
    event.sender.send('processing-status', { 
      step: 'normalize', 
      message: 'جاري تطبيع البيانات...' 
    });
    
    const normalizedData = await processors.dataNormalizer.normalize(
      extractedData,
      processors.templateParser.templateData
    );
    
    // Step 6: Validation
    event.sender.send('processing-status', { 
      step: 'validate', 
      message: 'جاري التحقق من البيانات...' 
    });
    
    const validationResults = processors.validationEngine.validate(normalizedData);
    
    return {
      success: true,
      data: normalizedData,
      validation: validationResults,
      raw: extractedData
    };
    
  } catch (error) {
    console.error('Error processing invoice:', error);
    return { 
      success: false, 
      error: error.message,
      stack: error.stack 
    };
  }
});

// 3. معالجة متعددة
ipcMain.handle('process-batch', async (event, files) => {
  const results = [];
  
  for (let i = 0; i < files.length; i++) {
    event.sender.send('batch-progress', {
      current: i + 1,
      total: files.length,
      fileName: files[i].name
    });
    
    try {
      const result = await processors.processInvoice(files[i]);
      results.push({ ...result, fileName: files[i].name });
    } catch (error) {
      results.push({ 
        success: false, 
        error: error.message,
        fileName: files[i].name 
      });
    }
  }
  
  return { success: true, results };
});

// 4. تصدير إلى Excel
ipcMain.handle('export-excel', async (event, { data, outputPath }) => {
  try {
    const templatePath = path.join(__dirname, '../../assets/Template.xlsx');
    await processors.excelWriter.write(data, templatePath, outputPath);
    
    return { success: true, path: outputPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 5. إنشاء تقرير PDF
ipcMain.handle('generate-report', async (event, { data, outputPath }) => {
  try {
    await processors.reportGenerator.generate(data, outputPath);
    return { success: true, path: outputPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 6. التحقق من VIN يدوياً
ipcMain.handle('validate-vin', async (event, vin) => {
  try {
    const isValid = processors.vinDecoder.validateChecksum(vin);
    return { success: true, valid: isValid };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 7. الحصول على القوائم المسموح بها
ipcMain.handle('get-allowed-values', async (event, fieldName) => {
  try {
    const values = processors.templateParser.getAllowedValues(fieldName);
    return { success: true, values };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 8. اختيار مجلد الحفظ
ipcMain.handle('select-output-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  
  if (!result.canceled) {
    return { success: true, path: result.filePaths[0] };
  }
  return { success: false };
});

// 9. حفظ الإعدادات
ipcMain.handle('save-settings', async (event, settings) => {
  try {
    const Store = require('electron-store');
    const store = new Store();
    store.set('settings', settings);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// 10. تحميل الإعدادات
ipcMain.handle('load-settings', async () => {
  try {
    const Store = require('electron-store');
    const store = new Store();
    const settings = store.get('settings', {});
    return { success: true, settings };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ============================================
// App Lifecycle
// ============================================

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  if (mainWindow) {
    mainWindow.webContents.send('app-error', {
      error: 'خطأ غير متوقع',
      details: error.message
    });
  }
});