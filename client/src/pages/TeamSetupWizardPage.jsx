import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TeamSetupWizard from '../compoenents/TeamSetupWizard';
import api from '../services/api';

const TeamSetupWizardPage = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleWizardSubmit = async (data) => {
    try {
      setSubmitting(true);

      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

      // تبدیل بازیکنان انتخابی به فرمتی که سرور انتظار دارد
      const selectedPlayers = data.players.map((p) => ({
        shopPlayerId: p.shopPlayerId || p._id || null,
        basePlayerId: p.basePlayerId || p.id || null,
        name: p.name,
        age: p.age,
        overall: p.overall,
        position: p.position,
        skills: p.skills,
        contract: {
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          originalCost: 0,
          isBasePlayer: true
        },
        isInjured: false,
        injuryEndTime: null
      }));

      // استفاده از API مشترک پروژه برای اتصال به آدرس HTTPS بک‌اند
      const response = await api.post('/team/create', {
        userId: storedUser._id || storedUser.id,
        teamName: data.team.name,
        teamCity: data.team.country,
        league: 'لیگ محلات دسته ۳',
        formation: data.team.formation,
        playStyle: data.team.playStyle,
        primaryColor: data.team.colors.primary,
        secondaryColor: data.team.colors.secondary,
        players: selectedPlayers
      });

      const result = response.data;

      // بروزرسانی اطلاعات کاربر در localStorage
      const updatedUser = {
        ...storedUser,
        ...result.user,
        teamName: result.user.teamName || data.team.name,
        teamCity: result.user.teamCity || data.team.country,
        league: result.user.league || { currentLeague: 'لیگ محلات دسته ۳' },
        formation: data.team.formation,
        playStyle: data.team.playStyle,
        teamColors: {
          primary: data.team.colors.primary,
          secondary: data.team.colors.secondary
        }
      };

      localStorage.setItem('user', JSON.stringify(updatedUser));

      alert('✅ تیم شما با موفقیت ایجاد شد!');
      navigate('/CoachProfile2');
    } catch (error) {
      console.error('Wizard submit error:', error);
      const message = error.response?.data?.message || error.message || 'خطای نامشخص';
      alert('❌ خطا در ثبت‌نام: ' + message);
      setSubmitting(false);
    }
  };

  return <TeamSetupWizard onSubmit={handleWizardSubmit} />;
};

export default TeamSetupWizardPage;
