const axios = require('axios');

const API_KEY = '41504B6C686D304475454250797662366635747A4A426639397A50466C627772513631574743616C4963773D';
const baseURL = `https://api.kavenegar.com/v1/${API_KEY}`;

async function sendTest() {
  try {
    const res = await axios.get(`${baseURL}/sms/send.json`, {
      params: { 
        receptor: '09016598093',
        message: 'سلام کاربر عزیز به سایت نورا خوش آمدی ',
        sender: '1000092083'     // خط دوم
      }
    });
    console.log('✅ موفقیت!', res.data.entries[0]);
  } catch (error) {
    console.error('❌ خطا:', error.response?.data?.return || error.message);
  }
}

sendTest();