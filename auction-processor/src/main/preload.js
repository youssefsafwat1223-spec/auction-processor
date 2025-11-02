const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload Script - الجسر الآمن بين Main Process و Renderer
 */
contextBridge.exposeInMainWorld('electronAPI', {
  // ============ معالجة الملفات ============
  uploadFiles: (filePaths) => ipcRenderer.invoke('upload-files', filePaths),
  
  openFileDialog: (options) => ipcRenderer.invoke('open-file-dialog', options),
  
  saveFileDialog: (options) => ipcRenderer.invoke('save-file-dialog', options),

  // ============ معالجة الفواتير ============
  processInvoice: (fileData) => ipcRenderer.invoke('process-invoice', fileData),
  
  manualVINEntry: (vin) => ipcRenderer.invoke('manual-vin-entry', vin),

  // ============ التحقق من الصحة ============
  getAllowedValues: (field, context) => 
    ipcRenderer.invoke('get-allowed-values', field, context),
  
  validateField: (fieldName, value, context) => 
    ipcRenderer.invoke('validate-field', fieldName, value, context),

  // ============ التصدير ============
  exportToExcel: (vehicleData, outputPath) => 
    ipcRenderer.invoke('export-to-excel', vehicleData, outputPath),
  
  generateReport: (vehicleData, outputPath) => 
    ipcRenderer.invoke('generate-report', vehicleData, outputPath),

  // ============ إدارة مفاتيح API ============
  saveAPIKey: (service, key) => 
    ipcRenderer.invoke('save-api-key', service, key),
  
  getAPIKey: (service) => 
    ipcRenderer.invoke('get-api-key', service),

  // ============ الاستماع للأحداث ============
  onProcessingStatus: (callback) => {
    ipcRenderer.on('processing-status', (event, data) => callback(data));
  },

  removeProcessingStatusListener: () => {
    ipcRenderer.removeAllListeners('processing-status');
  }
});