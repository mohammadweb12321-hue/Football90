import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LandscapeNotice } from './components/LandscapeNotice';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import Home from './pages/Home';
import Login from './compoenents/login'
import Register from './compoenents/Register';
import CoachProfile from './compoenents/CoachProfile';
import CoachProfile2 from './compoenents/coatchprofile2';
import Profile from './compoenents/Profile';
import Camp from './pages/camp';
import Morabi from './pages/Morabi';
import Hazfi from './pages/hazfi';
import HazfiTable from './pages/hazitable';
import Liga from './pages/liga';
import WeekTable from './pages/weektable';
import Player from './pages/player';
import Poshtibani from './pages/poshtibani';
import PlayerProfile from './pages/playerprofile';
import Shop from './pages/shop';
import Stadium from './pages/stadium';
import Tamrin from './pages/tamrin';
import Tv from './pages/tv';
import Addmin from './pages/Admin';
import Amar from './pages/Amar';
import Sponser from './pages/Sponser';
import Tarkib from './pages/tarkib';
import Shop2 from './pages/shop2';
import Home2 from './pages/home2';
import LoginBootstrap from './pages/loginb';
import About from './pages/about';
import Asli from './pages/Asli';
// به ابتدای فایل App.js این خطوط را اضافه کنید:
import shoptest from './pages/shoptest';
import Payment from './pages/Payment';
import PaymentCallback from './pages/PaymentCallback';
// در App.js تغییر دهید به:
//import { Transactions } from './pages/Transactions';
import WeekTable2 from './pages/weektable2';
import TeamRegistrationForm from './compoenents/TeamRegistrationForm'
import PackagePurchase from './compoenents/PackagePurchase';
import TeamSetupWizard from './compoenents/TeamSetupWizard';
import loader from './compoenents/loader';
import TeamSetupWizardPage from './pages/TeamSetupWizardPage';
import RewardsCenter from './pages/RewardsCenter';


function App() {
  return (
    <>
      <LandscapeNotice />
    <Routes>
      <Route path="/" element={<Asli />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/CoachProfile" element={<CoachProfile />} />
      <Route path="/CoachProfile2" element={<CoachProfile2 />} />
      <Route path="/Camp" element={<Camp />} />
      <Route path="/Morabi" element={<Morabi />} />
      <Route path="/Hazfi" element={<Hazfi />} />
      <Route path="/HazfiTable" element={<HazfiTable />} />
      <Route path="/Liga" element={<Liga />} />
      <Route path="/WeekTable" element={<WeekTable />} />
      <Route path="/Player" element={<Player />} />
      <Route path="/Poshtibani" element={<Poshtibani />} />
      <Route path="/PlayerProfile" element={<PlayerProfile />} />
      <Route path="/Shop" element={<Shop />} />
      <Route path="/Stadium" element={<Stadium />} />
      <Route path="/Tamrin" element={<Tamrin />} />
      <Route path="/Tv" element={<Tv />} />
      <Route path="/Addmin" element={<Addmin />} />
      <Route path="/Amar" element={<Amar />} />
      <Route path="/Sponser" element={<Sponser />} />
      <Route path="/Rewards" element={<RewardsCenter />} />
      <Route path="/DailyPrizes" element={<Navigate to="/Rewards?tab=daily" replace />} />
      <Route path="/Tarkib" element={<Tarkib />} />
      <Route path="/shop2" element={<Shop2 />} />
      <Route path="/Home2" element={<Home2 />} />
      <Route path="/LoginBootstrap" element={<LoginBootstrap />} />
      <Route path="/About" element={<About />} />
      <Route path="/Asli" element={<Asli />} />
      <Route path="/Profile" element={<Profile />} />
    
        <Route path="/payment" element={<Payment />} />
        <Route path="/paymentcallback" element={<PaymentCallback />} />
        <Route path="/shoptest" element={<shoptest />} />
        <Route path="/weektable2" element={<WeekTable2 />} />
        <Route path='/TeamRegistrationForm' element={<TeamRegistrationForm />} />
         <Route path='/PackagePurchase' element={<PackagePurchase />} />
         
        <Route path="/TeamSetupWizard" element={<TeamSetupWizardPage />} />

           <Route path="/loader" element={<loader />} />
    </Routes>
    </>
  );
}

export default App;
