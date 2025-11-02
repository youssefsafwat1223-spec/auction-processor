const axios = require('axios');

class VINDecoder {
  constructor() {
    this.nhtsaBaseUrl = process.env.NHTSA_API_URL || 'https://vpic.nhtsa.dot.gov/api';
    this.cache = new Map(); // تخزين مؤقت للنتائج
  }
  
  /**
   * فك تشفير VIN والحصول على معلومات المركبة
   * 
   * @param {string} vin - رقم VIN (17 حرف/رقم)
   * @returns {Object} بيانات المركبة
   * 
   * كيفية الحصول على API:
   * لا يحتاج API Key! مجاني 100%
   * الموقع الرسمي: https://vpic.nhtsa.dot.gov/api/
   */
  async decode(vin) {
    // التحقق من صحة VIN
    if (!this.isValidFormat(vin)) {
      throw new Error('VIN غير صحيح: يجب أن يكون 17 حرف/رقم بالضبط');
    }
    
    // التحقق من Checksum
    if (!this.validateChecksum(vin)) {
      console.warn('⚠️ VIN checksum validation failed - قد يكون VIN غير صحيح');
    }
    
    // التحقق من الكاش
    if (this.cache.has(vin)) {
      console.log('✅ Using cached VIN data');
      return this.cache.get(vin);
    }
    
    try {
      console.log(`🔍 Decoding VIN: ${vin}`);
      
      // استدعاء NHTSA API
      const url = `${this.nhtsaBaseUrl}/vehicles/DecodeVin/${vin}?format=json`;
      const response = await axios.get(url, { timeout: 10000 });
      
      if (!response.data || !response.data.Results) {
        throw new Error('لم يتم الحصول على نتائج من NHTSA');
      }
      
      // تحليل النتائج
      const results = response.data.Results;
      const vehicleData = this.parseNHTSAResults(results);
      
      // حفظ في الكاش
      this.cache.set(vin, vehicleData);
      
      console.log('✅ VIN decoded successfully');
      return vehicleData;
      
    } catch (error) {
      console.error('❌ Error decoding VIN:', error.message);
      throw new Error('فشل في فك تشفير VIN: ' + error.message);
    }
  }
  
  /**
   * تحليل نتائج NHTSA API
   */
  parseNHTSAResults(results) {
    const getValue = (variableName) => {
      const item = results.find(r => r.Variable === variableName);
      return item?.Value || null;
    };
    
    const data = {
      // معلومات أساسية
      make: getValue('Make'),  // Brand
      model: getValue('Model'),
      modelYear: getValue('Model Year'),
      vehicleType: getValue('Vehicle Type'),
      bodyClass: getValue('Body Class'),
      
      // المحرك
      engineConfiguration: getValue('Engine Configuration'),
      engineCylinders: getValue('Engine Number of Cylinders'),
      displacementCC: getValue('Displacement (CC)'),
      displacementL: getValue('Displacement (L)'),
      fuelTypePrimary: getValue('Fuel Type - Primary'),
      
      // ناقل الحركة
      transmissionStyle: getValue('Transmission Style'),
      transmissionSpeeds: getValue('Transmission Speeds'),
      driveType: getValue('Drive Type'),
      
      // الأوزان والأبعاد
      gvwr: getValue('Gross Vehicle Weight Rating (GVWR)'),
      gvwrTo: getValue('GVWR To'),
      curbWeightLBS: getValue('Curb Weight (lbs)'),
      
      // الركاب والأبواب
      doors: getValue('Doors'),
      windows: getValue('Windows'),
      seatingRows: getValue('Seating Rows'),
      seats: getValue('Seat Rows'),
      
      // بلد التصنيع
      manufacturer: getValue('Manufacturer Name'),
      plantCountry: getValue('Plant Country'),
      plantCity: getValue('Plant City'),
      plantState: getValue('Plant State'),
      
      // معلومات إضافية
      trim: getValue('Trim'),
      series: getValue('Series'),
      errorCode: getValue('Error Code'),
      errorText: getValue('Error Text'),
      
      // البيانات الخام
      rawData: results
    };
    
    // معالجة الوزن (تحويل lbs إلى kg)
    if (data.curbWeightLBS) {
      const weightLBS = parseFloat(data.curbWeightLBS.replace(/,/g, ''));
      if (!isNaN(weightLBS)) {
        data.weightKG = Math.round(weightLBS * 0.453592);
      }
    } else if (data.gvwr) {
      // إذا لم يكن Curb Weight متاحاً، نستخدم GVWR
      const gvwrMatch = data.gvwr.match(/(\d+)/);
      if (gvwrMatch) {
        const gvwrLBS = parseInt(gvwrMatch[1]);
        // Curb weight تقريباً 80% من GVWR
        data.weightKG = Math.round(gvwrLBS * 0.8 * 0.453592);
      }
    }
    
    // تنظيف نوع الوقود
    if (data.fuelTypePrimary) {
      data.fuelType = this.normalizeFuelType(data.fuelTypePrimary);
    }
    
    // تنظيف ناقل الحركة
    if (data.transmissionStyle) {
      data.gearboxType = this.normalizeTransmission(data.transmissionStyle);
    }
    
    // تنظيف نوع المركبة
    if (data.bodyClass) {
      data.type = this.normalizeBodyClass(data.bodyClass);
    }
    
    return data;
  }
  
  /**
   * التحقق من صحة تنسيق VIN
   */
  isValidFormat(vin) {
    if (!vin || typeof vin !== 'string') return false;
    
    // يجب أن يكون 17 حرف/رقم بالضبط
    if (vin.length !== 17) return false;
    
    // لا يحتوي على I, O, Q
    if (/[IOQ]/i.test(vin)) return false;
    
    // يحتوي فقط على أحرف وأرقام مسموح بها
    if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin)) return false;
    
    return true;
  }
  
  /**
   * التحقق من Checksum (الرقم التاسع)
   */
  validateChecksum(vin) {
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
   * تطبيع نوع الوقود
   */
  normalizeFuelType(fuelType) {
    const lowerFuel = fuelType.toLowerCase();
    
    if (lowerFuel.includes('gasoline') || lowerFuel.includes('petrol')) {
      return 'Petrol';
    } else if (lowerFuel.includes('diesel')) {
      return 'Diesel';
    } else if (lowerFuel.includes('electric')) {
      return 'Electric';
    } else if (lowerFuel.includes('hybrid')) {
      return 'Hybrid';
    } else if (lowerFuel.includes('flex')) {
      return 'Flex Fuel';
    } else if (lowerFuel.includes('cng') || lowerFuel.includes('natural gas')) {
      return 'CNG';
    }
    
    return fuelType;
  }
  
  /**
   * تطبيع ناقل الحركة
   */
  normalizeTransmission(transmission) {
    const lowerTrans = transmission.toLowerCase();
    
    if (lowerTrans.includes('automatic') || lowerTrans.includes('auto')) {
      return 'Automatic';
    } else if (lowerTrans.includes('manual') || lowerTrans.includes('mt')) {
      return 'Manual';
    } else if (lowerTrans.includes('cvt')) {
      return 'CVT';
    } else if (lowerTrans.includes('dual clutch') || lowerTrans.includes('dct')) {
      return 'Dual Clutch';
    }
    
    return transmission;
  }
  
  /**
   * تطبيع نوع الهيكل
   */
  normalizeBodyClass(bodyClass) {
    const lowerBody = bodyClass.toLowerCase();
    
    if (lowerBody.includes('sedan')) return 'Sedan';
    if (lowerBody.includes('suv') || lowerBody.includes('sport utility')) return 'SUV';
    if (lowerBody.includes('pickup') || lowerBody.includes('truck')) return 'Pickup';
    if (lowerBody.includes('van')) return 'Van';
    if (lowerBody.includes('coupe')) return 'Coupe';
    if (lowerBody.includes('hatchback')) return 'Hatchback';
    if (lowerBody.includes('wagon')) return 'Wagon';
    if (lowerBody.includes('convertible')) return 'Convertible';
    
    return bodyClass;
  }
  
  /**
   * فك تشفير سريع (بدون تفاصيل كاملة)
   */
  async quickDecode(vin) {
    if (!this.isValidFormat(vin)) {
      return null;
    }
    
    try {
      const url = `${this.nhtsaBaseUrl}/vehicles/DecodeVinValues/${vin}?format=json`;
      const response = await axios.get(url, { timeout: 5000 });
      
      if (response.data?.Results?.[0]) {
        const result = response.data.Results[0];
        return {
          make: result.Make,
          model: result.Model,
          year: result.ModelYear,
          valid: result.ErrorCode === '0'
        };
      }
      
      return null;
    } catch (error) {
      console.error('Quick decode failed:', error.message);
      return null;
    }
  }
  
  /**
   * مسح الكاش
   */
  clearCache() {
    this.cache.clear();
  }
}

module.exports = VINDecoder;