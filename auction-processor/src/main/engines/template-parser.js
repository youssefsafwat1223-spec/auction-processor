const ExcelJS = require('exceljs');

class TemplateParser {
  constructor() {
    this.templateData = null;
    this.fieldMappings = null;
    this.allowedValues = null;
    this.relationships = null;
  }
  
  /**
   * تحليل ملف القالب Template.xlsx
   */
  async parse(templatePath) {
    try {
      console.log('📋 Parsing template:', templatePath);
      
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(templatePath);
      
      // Sheet1: Template (الحقول)
      const templateSheet = workbook.getWorksheet('Template') || workbook.getWorksheet(1);
      if (!templateSheet) {
        throw new Error('لم يتم العثور على Sheet: Template');
      }
      
      // Sheet2: VehData (القوائم والعلاقات)
      const dataSheet = workbook.getWorksheet('VehData') || workbook.getWorksheet(2);
      if (!dataSheet) {
        throw new Error('لم يتم العثور على Sheet: VehData');
      }
      
      // استخراج الحقول من Sheet1
      this.fieldMappings = this.extractFields(templateSheet);
      
      // استخراج القوائم من Sheet2
      this.allowedValues = this.extractAllowedValues(dataSheet);
      
      // بناء العلاقات (Brand → Model → Type)
      this.relationships = this.buildRelationships(dataSheet);
      
      this.templateData = {
        fields: this.fieldMappings,
        allowedValues: this.allowedValues,
        relationships: this.relationships
      };
      
      console.log('✅ Template parsed successfully');
      console.log(`   - Fields: ${Object.keys(this.fieldMappings).length}`);
      console.log(`   - Brands: ${this.allowedValues.Brand?.length || 0}`);
      console.log(`   - Models: ${this.allowedValues.Model?.length || 0}`);
      
      return this.templateData;
      
    } catch (error) {
      console.error('❌ Error parsing template:', error);
      throw error;
    }
  }
  
  /**
   * استخراج الحقول من Sheet1
   */
  extractFields(sheet) {
    const fields = {};
    
    // نفترض أن الحقول في العمود A والقيم في العمود B
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // تخطي العنوان
      
      const fieldName = row.getCell(1).value;
      const cellAddress = `B${rowNumber}`;
      
      if (fieldName) {
        const cleanName = fieldName.toString().replace(/\*/g, '').trim();
        
        fields[cleanName] = {
          cell: cellAddress,
          row: rowNumber,
          required: fieldName.toString().includes('*'),
          originalName: fieldName
        };
      }
    });
    
    return fields;
  }
  
  /**
   * استخراج القوائم المسموح بها من Sheet2
   */
  extractAllowedValues(sheet) {
    const values = {};
    const headers = [];
    
    // قراءة العناوين (الصف الأول)
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      const header = cell.value?.toString().trim();
      if (header) {
        headers[colNumber] = header;
        values[header] = [];
      }
    });
    
    // قراءة البيانات
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // تخطي العناوين
      
      row.eachCell((cell, colNumber) => {
        const header = headers[colNumber];
        const value = cell.value?.toString().trim();
        
        if (header && value && !values[header].includes(value)) {
          values[header].push(value);
        }
      });
    });
    
    // تنظيف القوائم
    Object.keys(values).forEach(key => {
      values[key] = values[key].filter(v => v && v !== 'null' && v !== 'undefined');
    });
    
    return values;
  }
  
  /**
   * بناء العلاقات بين الحقول
   */
  buildRelationships(sheet) {
    const relationships = {
      brandToModel: {},
      modelToType: {},
      brandToCountry: {}
    };
    
    // قراءة العناوين
    const headers = [];
    sheet.getRow(1).eachCell((cell, colNumber) => {
      headers[colNumber] = cell.value?.toString().trim();
    });
    
    // البحث عن أعمدة Brand, Model, Type, Manufacturing Country
    const brandCol = headers.indexOf('Brand');
    const modelCol = headers.indexOf('Model');
    const typeCol = headers.indexOf('Type');
    const countryCol = headers.indexOf('Manufacturing Country');
    
    // بناء العلاقات
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      
      const brand = row.getCell(brandCol)?.value?.toString().trim();
      const model = row.getCell(modelCol)?.value?.toString().trim();
      const type = row.getCell(typeCol)?.value?.toString().trim();
      const country = row.getCell(countryCol)?.value?.toString().trim();
      
      // Brand → Model
      if (brand && model) {
        if (!relationships.brandToModel[brand]) {
          relationships.brandToModel[brand] = [];
        }
        if (!relationships.brandToModel[brand].includes(model)) {
          relationships.brandToModel[brand].push(model);
        }
      }
      
      // Model → Type
      if (model && type) {
        if (!relationships.modelToType[model]) {
          relationships.modelToType[model] = [];
        }
        if (!relationships.modelToType[model].includes(type)) {
          relationships.modelToType[model].push(type);
        }
      }
      
      // Brand → Country
      if (brand && country) {
        if (!relationships.brandToCountry[brand]) {
          relationships.brandToCountry[brand] = [];
        }
        if (!relationships.brandToCountry[brand].includes(country)) {
          relationships.brandToCountry[brand].push(country);
        }
      }
    });
    
    return relationships;
  }
  
  /**
   * الحصول على القيم المسموح بها لحقل معين
   */
  getAllowedValues(fieldName) {
    if (!this.allowedValues) {
      throw new Error('القالب لم يتم تحليله بعد');
    }
    
    return this.allowedValues[fieldName] || [];
  }
  
  /**
   * الحصول على الموديلات المسموح بها لماركة معينة
   */
  getAllowedModels(brand) {
    if (!this.relationships) {
      throw new Error('القالب لم يتم تحليله بعد');
    }
    
    return this.relationships.brandToModel[brand] || [];
  }
  
  /**
   * الحصول على الأنواع المسموح بها لموديل معين
   */
  getAllowedTypes(model) {
    if (!this.relationships) {
      throw new Error('القالب لم يتم تحليله بعد');
    }
    
    return this.relationships.modelToType[model] || [];
  }
  
  /**
   * التحقق من صحة علاقة Brand → Model
   */
  isValidBrandModel(brand, model) {
    const allowedModels = this.getAllowedModels(brand);
    return allowedModels.includes(model);
  }
  
  /**
   * التحقق من صحة علاقة Model → Type
   */
  isValidModelType(model, type) {
    const allowedTypes = this.getAllowedTypes(model);
    return allowedTypes.includes(type);
  }
  
  /**
   * الحصول على معلومات حقل
   */
  getFieldInfo(fieldName) {
    if (!this.fieldMappings) {
      throw new Error('القالب لم يتم تحليله بعد');
    }
    
    return this.fieldMappings[fieldName] || null;
  }
  
  /**
   * الحصول على جميع الحقول المطلوبة
   */
  getRequiredFields() {
    if (!this.fieldMappings) {
      throw new Error('القالب لم يتم تحليله بعد');
    }
    
    return Object.keys(this.fieldMappings).filter(
      key => this.fieldMappings[key].required
    );
  }
}

module.exports = TemplateParser;