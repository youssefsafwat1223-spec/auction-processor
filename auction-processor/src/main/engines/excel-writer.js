const ExcelJS = require('exceljs');
const path = require('path');

class ExcelWriter {
  constructor() {
    this.fieldMapping = {
      // الحقول الأساسية - عدّل الأرقام حسب القالب الفعلي
      'HSCode': 'B2',
      'Additional Description': 'B3',
      'Country Of Origin Code': 'B4',
      'Invoice Number': 'B5',
      'Item Condition': 'B6',
      'COO Cert Original': 'B7',
      'Container Number': 'B8',
      
      // معلومات المركبة
      'Brand': 'B9',
      'Model': 'B10',
      'Type': 'B11',
      'Model Year': 'B12',
      'Manufacturing Year': 'B13',
      'Engine Capacity': 'B14',
      'No. Of Cylinders': 'B15',
      'Fuel Type': 'B16',
      'Gearbox Type': 'B17',
      'Weight': 'B18',
      'Allowed Cargo Weight': 'B19',
      'Allowed No. of Passengers': 'B20',
      
      // الألوان
      'Color1': 'B21',
      'Color2': 'B22',
      'Color3': 'B23',
      
      // بلد التصنيع
      'Manufacturing Country': 'B24',
      'Imported From': 'B25',
      'Date of Import': 'B26',
      
      // الأرقام
      'Chassis Number': 'B27',
      'Engine Number': 'B28',
      
      // المالية
      'Currency': 'B29',
      'Item Value': 'B30',
      'Freight': 'B31',
      'Insurance': 'B32',
      
      // إضافي
      'Stock Type': 'B33',
      'Is Vehicle': 'B34'
    };
  }
  
  /**
   * كتابة البيانات إلى ملف Excel
   */
  async write(data, templatePath, outputPath) {
    try {
      console.log('📝 Writing to Excel:', outputPath);
      
      // فتح القالب
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(templatePath);
      
      // الحصول على Sheet1
      const sheet = workbook.getWorksheet('Template') || workbook.getWorksheet(1);
      if (!sheet) {
        throw new Error('لم يتم العثور على Sheet: Template');
      }
      
      // تعبئة الحقول
      this.fillFields(sheet, data);
      
      // إضافة الصور (إذا كانت موجودة)
      if (data.images && data.images.length > 0) {
        await this.addImages(workbook, sheet, data.images);
      }
      
      // حفظ الملف
      await workbook.xlsx.writeFile(outputPath);
      
      console.log('✅ Excel file written successfully');
      return { success: true, path: outputPath };
      
    } catch (error) {
      console.error('❌ Error writing Excel:', error);
      throw new Error('فشل في كتابة ملف Excel: ' + error.message);
    }
  }
  
  /**
   * تعبئة الحقول
   */
  fillFields(sheet, data) {
    Object.keys(data).forEach(fieldName => {
      const cellAddress = this.fieldMapping[fieldName];
      
      if (!cellAddress) {
        console.warn(`⚠️ No mapping for field: ${fieldName}`);
        return;
      }
      
      try {
        const cell = sheet.getCell(cellAddress);
        const value = this.formatValue(fieldName, data[fieldName]);
        
        cell.value = value;
        
        // تنسيق خاص لبعض الحقول
        if (fieldName.includes('Date')) {
          cell.numFmt = 'dd/mm/yyyy';
        } else if (fieldName.includes('Value') || fieldName.includes('Price') || fieldName.includes('Cost')) {
          cell.numFmt = '#,##0.00';
        }
        
      } catch (error) {
        console.error(`Error filling field ${fieldName}:`, error.message);
      }
    });
  }
  
  /**
   * تنسيق القيمة حسب نوع الحقل
   */
  formatValue(fieldName, value) {
    if (value === null || value === undefined) {
      return '';
    }
    
    // التواريخ
    if (fieldName.includes('Date')) {
      return this.formatDate(value);
    }
    
    // الأرقام
    if (fieldName.includes('Value') || fieldName.includes('Price') || 
        fieldName.includes('Weight') || fieldName.includes('Capacity')) {
      return parseFloat(value);
    }
    
    // نعم/لا
    if (fieldName === 'COO Cert Original' || fieldName === 'Is Vehicle') {
      return value === true || value === 'Yes' || value === 'Y' ? 'Y-Yes' : 'N-No';
    }
    
    // النص العادي
    return value.toString().trim();
  }
  
  /**
   * تنسيق التاريخ
   */
  formatDate(dateValue) {
    if (!dateValue) return '';
    
    // إذا كان التاريخ بالفعل بصيغة DD/MM/YYYY
    if (typeof dateValue === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(dateValue)) {
      const [day, month, year] = dateValue.split('/').map(Number);
      return new Date(year, month - 1, day);
    }
    
    // إذا كان التاريخ بصيغة MM/DD/YYYY (أمريكي)
    if (typeof dateValue === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(dateValue)) {
      const [month, day, year] = dateValue.split('/').map(Number);
      return new Date(year, month - 1, day);
    }
    
    // إذا كان كائن Date
    if (dateValue instanceof Date) {
      return dateValue;
    }
    
    // محاولة تحويله
    const date = new Date(dateValue);
    return isNaN(date) ? '' : date;
  }
  
  /**
   * إضافة الصور إلى Excel
   */
  async addImages(workbook, sheet, imageUrls) {
    try {
      console.log(`📸 Adding ${imageUrls.length} images to Excel...`);
      
      // تحديد موقع الصور في الـSheet (افترض بدءاً من العمود F)
      const startCol = 6; // F
      const startRow = 2;
      const imageWidth = 200;
      const imageHeight = 150;
      
      for (let i = 0; i < Math.min(imageUrls.length, 10); i++) {
        try {
          const imageUrl = imageUrls[i];
          
          // تنزيل الصورة
          const axios = require('axios');
          const response = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: 10000
          });
          
          // إضافة الصورة إلى Workbook
          const imageId = workbook.addImage({
            buffer: response.data,
            extension: 'jpeg',
          });
          
          // حساب الموقع (صورتين في كل صف)
          const row = startRow + Math.floor(i / 2) * 8;
          const col = startCol + (i % 2) * 3;
          
          // إضافة الصورة إلى الـSheet
          sheet.addImage(imageId, {
            tl: { col: col, row: row },
            ext: { width: imageWidth, height: imageHeight }
          });
          
          console.log(`  ✓ Image ${i + 1} added`);
          
        } catch (error) {
          console.error(`  ✗ Failed to add image ${i + 1}:`, error.message);
        }
      }
      
      console.log('✅ Images added to Excel');
      
    } catch (error) {
      console.error('❌ Error adding images:', error);
      // لا نرمي خطأ - فقط نسجل التحذير
    }
  }
  
  /**
   * حفظ ملفات متعددة (Batch)
   */
  async writeBatch(dataArray, templatePath, outputDir) {
    const results = [];
    
    for (let i = 0; i < dataArray.length; i++) {
      try {
        const data = dataArray[i];
        const outputPath = path.join(
          outputDir,
          `vehicle_${data['Chassis Number'] || i + 1}.xlsx`
        );
        
        await this.write(data, templatePath, outputPath);
        results.push({ success: true, path: outputPath, data });
        
      } catch (error) {
        results.push({ 
          success: false, 
          error: error.message,
          data: dataArray[i]
        });
      }
    }
    
    return results;
  }
  
  /**
   * التحقق من القالب قبل الكتابة
   */
  async validateTemplate(templatePath) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(templatePath);
      
      const sheet = workbook.getWorksheet('Template') || workbook.getWorksheet(1);
      const dataSheet = workbook.getWorksheet('VehData') || workbook.getWorksheet(2);
      
      if (!sheet) {
        throw new Error('Sheet "Template" غير موجود');
      }
      
      if (!dataSheet) {
        throw new Error('Sheet "VehData" غير موجود');
      }
      
      console.log('✅ Template is valid');
      return true;
      
    } catch (error) {
      console.error('❌ Template validation failed:', error);
      throw error;
    }
  }
}

module.exports = ExcelWriter;