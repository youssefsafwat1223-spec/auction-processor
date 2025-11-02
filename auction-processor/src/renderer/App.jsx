import { useState, useEffect } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Download, Settings, Image as ImageIcon } from 'lucide-react';

export default function App() {
  const [files, setFiles] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [results, setResults] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [settings, setSettings] = useState({ outputDir: '' });

  useEffect(() => {
    // تحميل الإعدادات
    window.electronAPI?.loadSettings().then(res => {
      if (res.success) setSettings(res.settings);
    });
  }, []);

  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    const filePaths = uploadedFiles.map(f => ({
      name: f.name,
      path: f.path,
      size: f.size,
      type: f.type
    }));
    
    setFiles(prev => [...prev, ...filePaths]);
  };

  const processInvoices = async () => {
    if (files.length === 0) return;
    
    setProcessing(true);
    setResults(null);
    
    try {
      const processedResults = [];
      
      for (let i = 0; i < files.length; i++) {
        setCurrentStep(`معالجة ${i + 1} من ${files.length}: ${files[i].name}`);
        
        const result = await window.electronAPI.processInvoice(files[i]);
        processedResults.push({ ...result, fileName: files[i].name });
        
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      setResults(processedResults);
      setSelectedVehicle(processedResults[0]);
      
    } catch (error) {
      console.error('Processing error:', error);
      alert('حدث خطأ أثناء المعالجة: ' + error.message);
    } finally {
      setProcessing(false);
      setCurrentStep('');
    }
  };

  const exportToExcel = async () => {
    if (!selectedVehicle) return;
    
    const outputPath = await window.electronAPI.selectOutputFolder();
    if (!outputPath.success) return;
    
    const result = await window.electronAPI.exportExcel({
      data: selectedVehicle.data,
      outputPath: `${outputPath.path}/${selectedVehicle.fileName.replace(/\.[^/.]+$/, '')}.xlsx`
    });
    
    if (result.success) {
      alert('تم التصدير بنجاح! 🎉');
    }
  };

  const generateReport = async () => {
    if (!selectedVehicle) return;
    
    const outputPath = await window.electronAPI.selectOutputFolder();
    if (!outputPath.success) return;
    
    const result = await window.electronAPI.generateReport({
      data: selectedVehicle.data,
      outputPath: `${outputPath.path}/${selectedVehicle.fileName.replace(/\.[^/.]+$/, '')}.pdf`
    });
    
    if (result.success) {
      alert('تم إنشاء التقرير بنجاح! 📄');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-indigo-600" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              AuctionProcessor
            </h1>
          </div>
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Settings className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Upload Zone */}
        {!results && (
          <div className="mb-8">
            <label className="block">
              <div className="border-2 border-dashed border-indigo-300 rounded-2xl p-12 text-center hover:border-indigo-500 transition-all cursor-pointer bg-white/50 backdrop-blur-sm">
                <Upload className="w-16 h-16 mx-auto mb-4 text-indigo-400" />
                <p className="text-lg font-semibold text-gray-700 mb-2">
                  اسحب الفواتير هنا أو اضغط للاختيار
                </p>
                <p className="text-sm text-gray-500">
                  PDF, JPG, PNG (حتى 50 ميجا)
                </p>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </label>

            {/* Files List */}
            {files.length > 0 && (
              <div className="mt-6 space-y-2">
                {files.map((file, idx) => (
                  <div key={idx} className="bg-white rounded-lg p-4 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <div>
                        <p className="font-medium text-gray-800">{file.name}</p>
                        <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setFiles(files.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      حذف
                    </button>
                  </div>
                ))}

                <button
                  onClick={processInvoices}
                  disabled={processing}
                  className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {processing ? currentStep : `معالجة ${files.length} فاتورة`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Results */}
        {results && (
          <div className="grid grid-cols-12 gap-6">
            {/* Sidebar - List */}
            <div className="col-span-3 space-y-2">
              <h3 className="font-semibold text-gray-700 mb-3">النتائج ({results.length})</h3>
              {results.map((result, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedVehicle(result)}
                  className={`w-full text-left p-3 rounded-lg transition-all ${
                    selectedVehicle === result
                      ? 'bg-indigo-100 border-2 border-indigo-500'
                      : 'bg-white hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium truncate">{result.fileName}</span>
                    {result.success ? (
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            {/* Main Content */}
            <div className="col-span-9">
              {selectedVehicle && (
                <>
                  {/* Actions */}
                  <div className="bg-white rounded-xl p-4 mb-6 flex gap-3 shadow-sm">
                    <button
                      onClick={exportToExcel}
                      className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <Download className="w-5 h-5" />
                      تصدير Excel
                    </button>
                    <button
                      onClick={generateReport}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <FileText className="w-5 h-5" />
                      إنشاء تقرير PDF
                    </button>
                  </div>

                  {/* Vehicle Data */}
                  <div className="bg-white rounded-xl p-6 shadow-sm">
                    <h3 className="text-xl font-bold text-gray-800 mb-6">بيانات المركبة</h3>
                    
                    {selectedVehicle.success ? (
                      <div className="space-y-6">
                        {/* Basic Info */}
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-3">معلومات أساسية</h4>
                          <div className="grid grid-cols-2 gap-4">
                            {Object.entries(selectedVehicle.data).slice(0, 10).map(([key, value]) => (
                              <DataField
                                key={key}
                                label={key}
                                value={value}
                                validation={selectedVehicle.validation?.fields?.[key]}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Images */}
                        {selectedVehicle.data.images?.length > 0 && (
                          <div>
                            <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                              <ImageIcon className="w-5 h-5" />
                              صور المركبة ({selectedVehicle.data.images.length})
                            </h4>
                            <div className="grid grid-cols-3 gap-3">
                              {selectedVehicle.data.images.slice(0, 6).map((img, idx) => (
                                <img
                                  key={idx}
                                  src={img}
                                  alt={`صورة ${idx + 1}`}
                                  className="w-full h-32 object-cover rounded-lg"
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Validation Errors */}
                        {selectedVehicle.validation?.errors?.length > 0 && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <h4 className="font-semibold text-red-800 mb-2">أخطاء التحقق</h4>
                            <ul className="space-y-1">
                              {selectedVehicle.validation.errors.map((err, idx) => (
                                <li key={idx} className="text-sm text-red-700">
                                  • {err.field}: {err.error}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                        <p className="text-red-800 font-semibold">{selectedVehicle.error}</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DataField({ label, value, validation }) {
  const isInvalid = validation && !validation.valid;
  
  return (
    <div className={`p-3 rounded-lg ${isInvalid ? 'bg-red-50 border border-red-300' : 'bg-gray-50'}`}>
      <label className="text-xs font-semibold text-gray-600 block mb-1">
        {label}
      </label>
      <p className={`text-sm ${isInvalid ? 'text-red-700' : 'text-gray-800'} font-medium`}>
        {value || '—'}
      </p>
      {isInvalid && (
        <p className="text-xs text-red-600 mt-1">⚠️ {validation.error}</p>
      )}
    </div>
  );
}