const stringSimilarity = require('string-similarity');

class ValidationEngine {
  constructor(templateData) {
    this.templateData = templateData;
    this.strictMode = process.env.STRICT_VALIDATION !== 'false';
    this.minConfidence = parseFloat(process.env.MIN_CONFIDENCE_SCORE) || 0.85;
  }
  
  /**
   * التحقق من جميع البيانات
   */
  validate(data) {
    const results = {
      valid: true,
      errors: [],
      warnings: [],
      fields: {}
    };
    
    // التحقق من كل حقل
    Object.keys(data).forEach(fieldName => {
      const fieldResult = this.validateField(fieldName, data[fieldName], data);
      results.fields[fieldName] = fieldResult;
      
      if (!fieldResult.valid) {
        results.valid = false;
        results.errors.push({
          field: fieldName,
          error: fieldResult.error,
          value: data[fieldName]
        });
      }
      
      if (fieldResult.warning) {
        results.warnings.push({
          field: fieldName,
          warning: fieldResult.warning,
          value: data[fieldName]
        });
      }
    });
    
    // التحقق من الحقول المطلوبة
    const requiredFields = this.templateData.fields 
      ? Object.keys(this.templateData.fields).filter(
          key => this.templateData.fields[key].required
        )
      : [];
    
    requiredFields.forEach(field => {
      if (!data[field] || data[field] === null || data[field] === '') {
        results.valid = false;
        results.errors.push({
          field: field,
          error: 'حقل إلزامي فارغ',
          value: null
        });
      }
    });
    
    console.log(`✅ Validation completed: ${results.errors.length} errors, ${results.warnings.length} warnings`);
    
    return results;
  }
  
  /**
   * التحقق من حقل واحد
   */
  validateField(fieldName, value, context = {}) {
    const result = {
      valid: true,
      error: null,
      warning: null,
      suggestions: []
    };
    
    // إذا كانت القيمة فارغة
    if (value === null || value === undefined || value === '') {
      return result; // سيتم التحقق من الحقول المطلوبة في مكان آخر
    }
    
    // التحقق حسب نوع الحقل
    switch (fieldName) {
      case 'Brand':
        return this.validateBrand(value);
      
      case 'Model':
        return this.validateModel(value, context.Brand);
      
      case 'Type':
        return this.validateType(value, context.Model);
      
      case 'Chassis Number':
      case 'VIN Number':
        return this.validateVIN(value);
      
      case 'Model Year':
      case 'Manufacturing Year':
        return this.validateYear(value);
      
      case 'Date of Import':
      case 'Invoice Date':
      case 'Sale Date':
        return this.validateDate(value);
      
      case 'Weight':
      case 'Allowed Cargo Weight':
        return this.validateWeight(value);
      
      case 'Engine Capacity':
        return this.validateEngineCapacity(value);
      
      case 'No. Of Cylinders':
        return this.validateCylinders(value);
      
      case 'Color1':
      case 'Color2':
      case 'Color3':
        return this.validateColor(value);
      
      case 'Fuel Type':
        return this.validateFuelType(value);
      
      case 'Gearbox Type':
        return this.validateGearbox(value);
      
      case 'Item Value':
      case 'Sale Price':
      case 'Total Cost':
        return this.validatePrice(value);
      
      default:
        // للحقول الأخرى، تحقق فقط من القوائم إذا كانت موجودة
        if (this.templateData.allowedValues[fieldName]) {
          return this.validateAgainstList(value, fieldName);
        }
        return result;
    }
  }
  
  /**
   * التحقق من الماركة
   */
  validateBrand(value) {
    return this.validateAgainstList(value, 'Brand');
  }
  
  /**
   * التحقق من الموديل (مع مراعاة الماركة)
   */
  validateModel(value, brand) {
    const result = this.validateAgainstList(value, 'Model');
    
    // التحقق من العلاقة مع الماركة
    if (result.valid && brand) {
      const allowedModels = this.templateData.relationships.brandToModel[brand] || [];
      
      if (!allowedModels.includes(value)) {
        result.valid = false;
        result.error = `الموديل "${value}" غير متاح للماركة "${brand}"`;
        result.suggestions = allowedModels.slice(0, 5);
      }
    }
    
    return result;
  }
  
  /**
   * التحقق من النوع (مع مراعاة الموديل)
   */
  validateType(value, model) {
    const result = this.validateAgainstList(value, 'Type');
    
    // التحقق من العلاقة مع الموديل
    if (result.valid && model) {
      const allowedTypes = this.templateData.relationships.modelToType[model] || [];
      
      if (allowedTypes.length > 0 && !allowedTypes.includes(value)) {
        result.valid = false;
        result.error = `النوع "${value}" غير متاح للموديل "${model}"`;
        result.suggestions = allowedTypes;
      }
    }
    
    return result;
  }
  
  /**
   * التحقق من قائمة
   */
  validateAgainstList(value, listName) {
    const result = {
      valid: true,
      error: null,
      warning: null,
      suggestions: []
    };
    
    const allowedValues = this.templateData.allowedValues[listName] || [];
    
    if (allowedValues.length === 0) {
      return result; // لا توجد قائمة للتحقق منها
    }
    
    // مطابقة حرفية (case-insensitive)
    const exactMatch = allowedValues.find(
      v => v.toLowerCase() === value.toString().toLowerCase()
    );
    
    if (exactMatch) {
      // إذا كانت المطابقة ليست دقيقة تماماً (حروف كبيرة/صغيرة)
      if (exactMatch !== value) {
        result.warning = `يُفضل استخدام: "${exactMatch}" بدلاً من "${value}"`;
        result.suggestions = [exactMatch];
      }
      return result;
    }
    
    // لا توجد مطابقة دقيقة - ابحث عن أقرب تطابق
    const matches = stringSimilarity.findBestMatch(
      value.toString(),
      allowedValues
    );
    
    const bestMatch = matches.bestMatch;
    
    if (bestMatch.rating >= this.minConfidence) {
      // تطابق قريب جداً - اقتراح
      result.valid = !this.strictMode; // في الوضع الصارم، نرفض
      result.error = `القيمة "${value}" غير موجودة في قائمة ${listName}`;
      result.warning = `هل تقصد: "${bestMatch.target}"؟`;
      result.suggestions = [bestMatch.target];
    } else {
      // لا يوجد تطابق قريب
      result.valid = false;
      result.error = `القيمة "${value}" غير موجودة في قائمة ${listName}`;
      
      // أفضل 5 اقتراحات
      const topMatches = matches.ratings
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 5)
        .map(m => m.target);
      
      result.suggestions = topMatches;
    }
    
    return result;
  }
  
  /**
   * التحقق من VIN
   */
  validateVIN(value) {
    const result = {
      valid: true,
      error: null,
      warning: null,
      suggestions: []
    };
    
    // يجب أن يكون 17 حرف/رقم
    if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(value)) {
      result.valid = false;
      result.error = 'VIN يجب أن يكون 17 حرف/رقم بالضبط (بدون I, O, Q)';
      return result;
    }
    
    // التحقق من Checksum
    if (!this.validateVINChecksum(value)) {
      result.warning = 'VIN checksum غير صحيح - قد يكون VIN خاطئ';
    }
    
    return result;
  }
  
  /**
   * التحقق من VIN Checksum
   */
  validateVINChecksum(vin) {
    const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
    const transliteration = {
      A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
      J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
      S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9
    };
    
    let sum = 0;
    for (let i = 0; i < 17; i++) {
      const char = vin[i].toUpperCase();
      const value = isNaN(char) ? transliteration[char] : parseInt(char);
      sum += value * weights[i];
    }
    
    const checkDigit = sum % 11;
    const expectedChar = checkDigit === 10 ? 'X' : checkDigit.toString();
    
    return vin[8].toUpperCase() === expectedChar;
  }
  
  /**
   * التحقق من السنة
   */
  validateYear(value) {
    const result = { valid: true, error: null, warning: null, suggestions: [] };
    
    const year = parseInt(value);
    const currentYear = new Date().getFullYear();
    
    if (isNaN(year) || year < 1900 || year > currentYear + 1) {
      result.valid = false;
      result.error = `السنة "${value}" غير صحيحة (يجب أن تكون بين 1900 و ${currentYear + 1})`;
    }
    
    return result;
  }
  
  /**
   * التحقق من التاريخ
   */
  validateDate(value) {
    const result = { valid: true, error: null, warning: null, suggestions: [] };
    
    // صيغة مطلوبة: DD/MM/YYYY
    const datePattern = /^\d{2}\/\d{2}\/\d{4}$/;
    
    if (!datePattern.test(value)) {
      result.valid = false;
      result.error = 'التاريخ يجب أن يكون بصيغة DD/MM/YYYY';
      return result;
    }
    
    // التحقق من صحة التاريخ
    const [day, month, year] = value.split('/').map(Number);
    const date = new Date(year, month - 1, day);
    
    if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
      result.valid = false;
      result.error = 'تاريخ غير صحيح';
    }
    
    return result;
  }
  
  /**
   * التحقق من الوزن
   */
  validateWeight(value) {
    const result = { valid: true, error: null, warning: null, suggestions: [] };
    
    const weight = parseFloat(value);
    
    if (isNaN(weight) || weight <= 0 || weight > 50000) {
      result.valid = false;
      result.error = 'الوزن يجب أن يكون رقم بين 1 و 50000 كجم';
    }
    
    return result;
  }
  
  /**
   * التحقق من سعة المحرك
   */
  validateEngineCapacity(value) {
    const result = { valid: true, error: null, warning: null, suggestions: [] };
    
    const capacity = parseFloat(value);
    
    if (isNaN(capacity) || capacity <= 0 || capacity > 10000) {
      result.valid = false;
      result.error = 'سعة المحرك يجب أن تكون رقم بين 1 و 10000 cc';
    }
    
    return result;
  }
  
  /**
   * التحقق من عدد الأسطوانات
   */
  validateCylinders(value) {
    const result = { valid: true, error: null, warning: null, suggestions: [] };
    
    const cylinders = parseInt(value);
    const validCylinders = [2, 3, 4, 5, 6, 8, 10, 12, 16];
    
    if (!validCylinders.includes(cylinders)) {
      result.valid = false;
      result.error = `عدد الأسطوانات يجب أن يكون من: ${validCylinders.join(', ')}`;
      result.suggestions = validCylinders.map(String);
    }
    
    return result;
  }
  
  /**
   * التحقق من اللون
   */
  validateColor(value) {
    return this.validateAgainstList(value, 'Color');
  }
  
  /**
   * التحقق من نوع الوقود
   */
  validateFuelType(value) {
    return this.validateAgainstList(value, 'Fuel Type');
  }
  
  /**
   * التحقق من ناقل الحركة
   */
  validateGearbox(value) {
    return this.validateAgainstList(value, 'Gearbox Type');
  }
  
  /**
   * التحقق من السعر
   */
  validatePrice(value) {
    const result = { valid: true, error: null, warning: null, suggestions: [] };
    
    const price = parseFloat(value);
    
    if (isNaN(price) || price < 0) {
      result.valid = false;
      result.error = 'السعر يجب أن يكون رقم موجب';
    }
    
    return result;
  }
}

module.exports = ValidationEngine;