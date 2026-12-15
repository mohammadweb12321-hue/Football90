import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/coatch.css';
import '../images/استادیوم.jpg'
import '../styles/playerprofile.css'
import image1 from '../کارت ها/کارت شجاع خلیل زاده.png' 
import image2 from '../کارت ها/کارت-آرمین-سهرابیان.png'
import image3 from '../کارت ها/کارت-احسان-حاج-صفی.png'
import image4 from '../کارت ها/کارت-احسان-پهلوان.png'
import image5 from '../کارت ها/کارت-امید-نورافکن.png'
import image6 from '../کارت ها/کارت-داریوش-شجاعیان.png'
import image7 from '../کارت ها/کارت-ساسان-انصاری.png'
import image8 from '../کارت ها/کارت-سیامک-نعمتی.png'
import image9 from '../کارت ها/کارت-علی-شجاعی.png'
import image10 from '../کارت ها/کارت-فرشید-باقری.png'
import image11 from '../کارت ها/کارت-محمد-دانشگر.png'
import image12 from '../images/کاپ 1.png'
import image13 from '../images/کاپ 2.png'
import image14 from '../images/کاپ 3.png'
import image15 from '../images/کاپ 4.png'
import image16 from '../images/کاپ 5.png'
import image17 from '../images/کاپ 6.png'
import image18 from '../images/کاپ 7.png'
import image19 from '../images/کاپ 8.png'
import image20 from '../images/کاپ 9.png'
import image21 from '../images/کاپ-10.png'
import image22 from '../images/fr13632221_Soccer_Ball_Png_www.gfiles.ir.png'
import { FaHome, FaUser, FaChartBar, FaClipboardList, FaDumbbell, FaUsers, FaChalkboardTeacher, FaShoppingCart, FaComments } from 'react-icons/fa';
import cashImage from '../images/cash.png';
import Image100 from '../images/98.png'
import Image200 from '../images/pngimg.com - coin_PNG36871.png';
import Image300 from '../images/pie-chart.png';
import Image400 from '../images/private-account.png';
import image32 from '../images/pngimg.com - coin_PNG36871.png'
import image342 from '../43dTsdAd06GgymszsvqoLmJI6UVlw6wJle33K3kI (1)/فیروز-کریمی.png'
import imageFcb from '../images/FCB.svg.png'
import imagePcg from '../images/4photoshop-psg-vector-logo-لوگو-پاری-سن-ژرمن.jpg'
import { useUser } from '../contexts/UserContext';
import logo from '../images/favicon.png'
import imagePcg1 from '../images/psg-logo-1.png'
import Sidebar from '../compoenents/Sidebar';
import SlamHeader from '../compoenents/SlamHeader';
import "../styles/risponsive.css"
import { squadService, normalizePlayers } from '../services/squadService';

const IMAGE_BASE_URL = process.env.REACT_APP_API_URL || 'https://api.nourraai.ir';

function getPlayerImage(player) {
  if (!player?.image) return null;
  if (player.image.startsWith('http')) return player.image;
  if (player.image.startsWith('/uploads/')) return `${IMAGE_BASE_URL}${player.image}`;
  return `${IMAGE_BASE_URL}/uploads/players/${player.image}`;
}

function PlayerProfile() {
  const { user, setUser } = useUser();
  const [loading, setLoading] = useState(true);
  const [teamData, setTeamData] = useState({
    players: [],
    coach: null,
    teamName: '',
    league: '',
    teamPower: 0,
    rank: 0,
    manager: '',
    description: '',
    lineup: []
  });

  useEffect(() => {
    loadTeamData();
  }, []);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      const squadData = await squadService.getPlayers();
      const players = normalizePlayers(squadData.players || []);

      setTeamData({
        players,
        coach: squadData.coach || null,
        teamName: squadData.teamName || squadData.username || '',
        league: squadData.league?.currentLeague || squadData.league || '',
        teamPower: squadData.teamPower || 0,
        rank: squadData.rank || 0,
        manager: squadData.manager || (squadData.coach?.name || ''),
        description: squadData.description || '',
        lineup: squadData.lineup || []
      });

      if (setUser) {
        setUser(prev => ({
          ...(prev || {}),
          ...squadData,
          players
        }));
      }
    } catch (error) {
      console.error('Error loading team data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container1">
        <div className="con1">
          <Sidebar />
          <div className="main1" style={{ padding: '2rem', textAlign: 'center' }}>
            <p>در حال بارگذاری...</p>
          </div>
        </div>
      </div>
    );
  }

  const displayData = teamData;
  const players = displayData.players || [];
  const coach = displayData.coach;

  return (
    <div className="container1">
      <div className="con1">
        <Sidebar />
        <div className="main1">
          <SlamHeader onRefresh={loadTeamData} />
          <div className="cardd27">
            <div className="basa">
              <div className='jrwsf'>
                <div className='wdkwdk'>
                  <img src={image342} alt=""/>
                </div>
                <div className='kjzds'>
                  <div className='lkkjk'> 
                    <img className='fcec' src={image22} alt=""/>
                  </div>
                  <div className="bapa">
                    <img src={image12} alt=""/>
                    <img src={image13} alt=""/>
                    <img src={image14} alt=""/>
                    <img src={image15} alt=""/>
                    <img src={image16} alt=""/>
                    <img src={image17} alt=""/>
                    <img src={image18} alt=""/>
                    <img src={image19} alt=""/>
                    <img src={image20} alt=""/>
                    <img src={image21} alt=""/>
                  </div>
                  <div className='hsa'>
                    <div className='numbber'>{players.length}</div>
                    <div className='numbber'>{coach ? coach.quality : 0}</div>
                    <div className='numbber'>{displayData.teamPower || 0}</div>
                    <div className='numbber'>{displayData.rank || 0}</div>
                    <div className='numbber'>0</div>
                    <div className='numbber'>0</div>
                    <div className='numbber'>0</div>
                    <div className='numbber'>0</div>
                    <div className='numbber2'>{displayData.league ? 1 : 0}</div>
                  </div>
                </div>
              </div>

              <div className='ekjwekj'>
                <div className='invar'>
                  <img src={(user && user.teamLogo) || imagePcg1} alt="team logo" />
                  <div className='qazf'>
                    <img src={logo} alt="logo" />
                    <h4>{displayData.teamName || user?.teamName || 'اطلاعات وارد نشده'}</h4>
                    <img src={logo} alt="logo" />
                  </div>
                </div>
              </div>

              <div className='invar4'>
                <h4>سطح تیم: {displayData.league || 'اطلاعات وارد نشده'}</h4>
                <h4>قدرت تیم: {displayData.teamPower ?? 'اطلاعات وارد نشده'}</h4>
                <h4>رتبه تیم: {displayData.rank ?? 'اطلاعات وارد نشده'}</h4>
                <h4>ترکیب: {(displayData.lineup && displayData.lineup.length) ? displayData.lineup.join(', ') : 'اطلاعات وارد نشده'}</h4>
                <h4>سرمربی: {coach ? `${coach.name} (کیفیت: ${coach.quality})` : (displayData.manager || 'ندارد')}</h4>
                <h4>توضیحات: {displayData.description || 'اطلاعات وارد نشده'}</h4>
              </div>
            </div>

            {/* بخش بازیکنان - داینامیک از API */}
            <div className="pasa">
              {players.length > 0 ? (
                players.map((player) => {
                  const playerImage = getPlayerImage(player);
                  return (
                    <div key={player._id} className="player" style={{ position: 'relative' }}>
                      {playerImage ? (
                        <img src={playerImage} alt={player.name} />
                      ) : (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          minHeight: '80px',
                          backgroundColor: '#28a745',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '24px',
                          fontWeight: 'bold'
                        }}>
                          {player.name?.charAt(0) || '?'}
                        </div>
                      )}
                      <div style={{
                        position: 'absolute',
                        bottom: '0',
                        left: '0',
                        right: '0',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: 'white',
                        padding: '5px 10px',
                        borderRadius: '5px',
                        fontSize: '12px',
                        textAlign: 'center'
                      }}>
                        {player.name} | {player.position} | OVR: {player.overall}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: 'center', padding: '20px', color: '#999', width: '100%' }}>
                  <h4>هنوز بازیکنی خریداری نشده است</h4>
                  <p>از فروشگاه بازیکن خریداری کنید</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlayerProfile;
