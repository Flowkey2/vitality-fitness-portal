import { useState } from 'react';
import { analyzeFitness } from './api';
import squatImg from './assets/squat_guide.png';
import pushupImg from './assets/pushup_guide.png';
import plankImg from './assets/plank_guide.png';
import bridgeImg from './assets/bridge_guide.png';
import cardioImg from './assets/cardio_guide.png';

const getWorkoutImage = (workoutText, detailsText) => {
  const text = (workoutText + ' ' + detailsText).toLowerCase();
  if (text.includes('squat')) return { img: squatImg, name: 'Lower Body Alignment Guide (Squats)' };
  if (text.includes('push-up') || text.includes('pushup') || text.includes('press') || text.includes('push day') || text.includes('thrusters')) {
    return { img: pushupImg, name: 'Upper Body Resistance Guide (Push-ups)' };
  }
  if (text.includes('plank') || text.includes('core') || text.includes('ab ') || text.includes('twists') || text.includes('crunches')) {
    return { img: plankImg, name: 'Isometric Core Activation Guide (Planks)' };
  }
  if (text.includes('bridge') || text.includes('romanian') || text.includes('deadlifts') || text.includes('glute')) {
    return { img: bridgeImg, name: 'Posterior Chain Calibration Guide (Bridges)' };
  }
  return { img: cardioImg, name: 'Metabolic Cardio Conditioning Guide (HIIT)' };
};

import { 
  User, 
  Activity, 
  Dumbbell, 
  Apple, 
  Droplet, 
  ArrowRight, 
  ArrowLeft, 
  RefreshCw, 
  Scale, 
  Heart, 
  Calendar, 
  Check, 
  Flame,
  Award,
  Sparkles,
  ChevronRight,
  Plus,
  Minus,
  Play,
  Image
} from 'lucide-react';

export default function App() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    age: 25,
    height: 175, // in cm
    weight: 70,  // in kg
    gender: 'male',
    activityLevel: 'moderately_active',
    goal: 'weight_loss',
    dietaryPreference: 'non-veg',
    targetBodyType: 'athletic',
    userId: ''
  });

  // Calculation Results
  const [results, setResults] = useState(null);

  // Water tracker local state
  const [waterCups, setWaterCups] = useState(0);

  // Active workout day tab
  const [activeDay, setActiveDay] = useState('Monday');
  
  // Exercise playlist and video state
  const [activeExerciseIdx, setActiveExerciseIdx] = useState(0);
  const [mediaTab, setMediaTab] = useState('video');

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (validationError) setValidationError('');
  };

  const validateStep1 = () => {
    if (!formData.name.trim()) {
      setValidationError('Please enter your name to personalize your dashboard.');
      return false;
    }
    if (formData.age < 12 || formData.age > 100) {
      setValidationError('Age must be between 12 and 100.');
      return false;
    }
    if (formData.height < 100 || formData.height > 250) {
      setValidationError('Height must be between 100 and 250 cm.');
      return false;
    }
    if (formData.weight < 30 || formData.weight > 250) {
      setValidationError('Weight must be between 30 and 250 kg.');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleBackStep = () => {
    setStep(1);
    setValidationError('');
  };

  const handleCalculate = async () => {
    setLoading(true);
    setValidationError('');
    
    // Format payload
    const payload = {
      weight_kg: formData.weight,
      height_m: formData.height / 100, // convert to meters
      age_years: formData.age,
      gender_num: formData.gender === 'male' ? 1 : 0,
      activity_level: formData.activityLevel,
      goal: formData.goal,
      target_body_type: formData.targetBodyType,
      user_id: formData.userId || formData.name.trim().toLowerCase().replace(/\s+/g, '_')
    };

    const apiResult = await analyzeFitness(payload);
    
    if (apiResult) {
      setResults(apiResult);
      // Pre-set water target or reset cup count
      setWaterCups(0);
      // Find dynamic first day or default Monday
      if (apiResult.workout_routine && apiResult.workout_routine.schedule && apiResult.workout_routine.schedule.length > 0) {
        setActiveDay(apiResult.workout_routine.schedule[0].day);
      }
      setStep(3);
    } else {
      setValidationError('An error occurred during calculations. Please try again.');
    }
    setLoading(false);
  };

  const handleReset = () => {
    setStep(1);
    setResults(null);
    setWaterCups(0);
    setActiveExerciseIdx(0);
    setMediaTab('video');
  };

  // Helper to get BMI styling
  const getBmiCategory = (bmi) => {
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-amber-400 border-amber-400/30 bg-amber-400/10' };
    if (bmi < 25) return { label: 'Optimal/Healthy', color: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-amber-400 border-amber-400/30 bg-amber-400/10' };
    return { label: 'Metabolic Optimization Required', color: 'text-rose-400 border-rose-400/30 bg-rose-400/10' };
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between text-gray-100 overflow-x-hidden">
      {/* Background neon glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/15 blur-[120px] pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute top-[30%] right-[10%] w-[35%] h-[35%] rounded-full bg-fuchsia-500/5 blur-[100px] pointer-events-none animate-pulse" />

      {/* Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Activity className="w-5 h-5 text-gray-950 font-bold" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-indigo-200 to-cyan-300 bg-clip-text text-transparent">
              VITALITY.AI
            </h1>
            <p className="text-[10px] tracking-wider text-indigo-400/80 font-semibold uppercase">Bio-Metric Optimization</p>
          </div>
        </div>
        {step === 3 && (
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-300"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            New Calculation
          </button>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center items-center z-10">
        
        {/* Step Indicator (Layer 1 and 2 only) */}
        {step < 3 && (
          <div className="w-full max-w-md mb-8 flex justify-between items-center px-4">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                step >= 1 ? 'bg-indigo-500 text-gray-950 shadow-md shadow-indigo-500/30' : 'bg-gray-800 text-gray-500 border border-gray-700'
              }`}>
                1
              </div>
              <span className={`text-xs font-semibold tracking-wide uppercase ${step === 1 ? 'text-indigo-400' : 'text-gray-500'}`}>Identity & Stats</span>
            </div>
            <div className="flex-1 h-[2px] bg-gray-800 mx-4" />
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                step >= 2 ? 'bg-indigo-500 text-gray-950 shadow-md shadow-indigo-500/30' : 'bg-gray-800 text-gray-500 border border-gray-700'
              }`}>
                2
              </div>
              <span className={`text-xs font-semibold tracking-wide uppercase ${step === 2 ? 'text-indigo-400' : 'text-gray-500'}`}>Ambition & Routine</span>
            </div>
          </div>
        )}

        {/* --- LAYER 1: IDENTITY & STATS --- */}
        {step === 1 && (
          <div className="w-full max-w-2xl glass-panel rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden transition-all duration-500 transform translate-y-0">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <div className="mb-8 text-center sm:text-left">
              <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-gray-100 to-indigo-200 bg-clip-text text-transparent">
                Establish Your Profile
              </h2>
              <p className="text-sm text-gray-400 mt-1">Provide your details to initiate full-body recomposition mapping.</p>
            </div>

            {validationError && (
              <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                {validationError}
              </div>
            )}

            <div className="space-y-6">
              {/* Name and Optional ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2">Name or Alias</label>
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-gray-900/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2">User ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. user_123"
                    value={formData.userId}
                    onChange={(e) => handleInputChange('userId', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-gray-900/50 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                  />
                </div>
              </div>

              {/* Gender Selector */}
              <div>
                <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2.5">Gender Selection</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleInputChange('gender', 'male')}
                    className={`flex items-center justify-center gap-3 p-4 rounded-xl border transition-all duration-300 ${
                      formData.gender === 'male' 
                        ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg shadow-indigo-500/10' 
                        : 'border-white/5 bg-gray-900/35 text-gray-400 hover:bg-gray-800/40 hover:text-gray-200'
                    }`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${formData.gender === 'male' ? 'border-indigo-400' : 'border-gray-500'}`}>
                      {formData.gender === 'male' && <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                    </div>
                    <span className="font-semibold text-sm tracking-wide">Male</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInputChange('gender', 'female')}
                    className={`flex items-center justify-center gap-3 p-4 rounded-xl border transition-all duration-300 ${
                      formData.gender === 'female' 
                        ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg shadow-indigo-500/10' 
                        : 'border-white/5 bg-gray-900/35 text-gray-400 hover:bg-gray-800/40 hover:text-gray-200'
                    }`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${formData.gender === 'female' ? 'border-indigo-400' : 'border-gray-500'}`}>
                      {formData.gender === 'female' && <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                    </div>
                    <span className="font-semibold text-sm tracking-wide">Female</span>
                  </button>
                </div>
              </div>

              {/* Age Slider */}
              <div className="p-4 rounded-2xl bg-gray-900/35 border border-white/5">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Age</span>
                  <span className="text-lg font-bold text-white tracking-wide">{formData.age} <span className="text-xs text-gray-400">years</span></span>
                </div>
                <input
                  type="range"
                  min="12"
                  max="100"
                  value={formData.age}
                  onChange={(e) => handleInputChange('age', parseInt(e.target.value))}
                  className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between text-[10px] text-gray-500 font-semibold mt-1">
                  <span>12 years</span>
                  <span>100 years</span>
                </div>
              </div>

              {/* Height and Weight Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Height */}
                <div className="p-4 rounded-2xl bg-gray-900/35 border border-white/5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Height</span>
                    <span className="text-lg font-bold text-white tracking-wide">{formData.height} <span className="text-xs text-gray-400">cm</span></span>
                  </div>
                  <input
                    type="range"
                    min="120"
                    max="220"
                    value={formData.height}
                    onChange={(e) => handleInputChange('height', parseInt(e.target.value))}
                    className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 font-semibold mt-1">
                    <span>120 cm</span>
                    <span>220 cm</span>
                  </div>
                </div>

                {/* Weight */}
                <div className="p-4 rounded-2xl bg-gray-900/35 border border-white/5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Weight</span>
                    <span className="text-lg font-bold text-white tracking-wide">{formData.weight} <span className="text-xs text-gray-400">kg</span></span>
                  </div>
                  <input
                    type="range"
                    min="35"
                    max="160"
                    value={formData.weight}
                    onChange={(e) => handleInputChange('weight', parseInt(e.target.value))}
                    className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 font-semibold mt-1">
                    <span>35 kg</span>
                    <span>160 kg</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Next Button */}
            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={handleNextStep}
                className="group flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-gray-950 shadow-lg shadow-indigo-500/25 transition-all duration-300 transform active:scale-95"
              >
                Continue Setup
                <ArrowRight className="w-4 h-4 text-gray-950 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        )}

        {/* --- LAYER 2: DAILY ROUTINE & AMBITION --- */}
        {step === 2 && (
          <div className="w-full max-w-3xl glass-panel rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden transition-all duration-500 transform translate-y-0">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />

            <div className="mb-8 text-center sm:text-left">
              <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-gray-100 to-cyan-200 bg-clip-text text-transparent">
                Ambition & Routine
              </h2>
              <p className="text-sm text-gray-400 mt-1">Define your habits and body goals to calculate target metrics.</p>
            </div>

            <div className="space-y-6">
              {/* Activity Level Selector */}
              <div>
                <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2.5">Active Routine</label>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { id: 'sedentary', title: 'Sedentary', desc: 'Desk bound, little to no physical training.' },
                    { id: 'lightly_active', title: 'Lightly Active', desc: 'Light active lifestyle or exercise 1-3 days/week.' },
                    { id: 'moderately_active', title: 'Moderately Active', desc: 'Active daily routine or dedicated sports 3-5 days/week.' },
                    { id: 'very_active', title: 'Very Active', desc: 'Demanding training or physical job 6-7 days/week.' },
                    { id: 'extra_active', title: 'Extra Active', desc: 'Extreme athlete level: two daily heavy sessions.' }
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleInputChange('activityLevel', item.id)}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all duration-300 ${
                        formData.activityLevel === item.id 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg' 
                          : 'border-white/5 bg-gray-900/35 text-gray-400 hover:bg-gray-800/40 hover:text-gray-300'
                      }`}
                    >
                      <span className="font-semibold text-sm block mb-1 text-white">{item.title}</span>
                      <span className="text-[10px] text-gray-400 leading-normal">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Goal Selector */}
              <div>
                <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2.5">Primary Fitness Goal</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'weight_loss', title: 'Weight Loss', icon: Flame, color: 'text-rose-400' },
                    { id: 'maintenance', title: 'Maintenance', icon: Scale, color: 'text-indigo-400' },
                    { id: 'muscle_gain', title: 'Muscle Gain', icon: Dumbbell, color: 'text-emerald-400' }
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleInputChange('goal', item.id)}
                        className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all duration-300 ${
                          formData.goal === item.id 
                            ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                            : 'border-white/5 bg-gray-900/35 text-gray-400 hover:bg-gray-800/40 hover:text-gray-300'
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${item.color}`} />
                        <span className="font-semibold text-sm text-white">{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dietary Preferences & Target Body Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Dietary Preference */}
                <div>
                  <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2.5">Dietary Preference</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['veg', 'vegan', 'non-veg'].map((pref) => (
                      <button
                        key={pref}
                        onClick={() => handleInputChange('dietaryPreference', pref)}
                        className={`py-2 px-3 rounded-lg border text-center text-xs font-semibold capitalize transition-all duration-300 ${
                          formData.dietaryPreference === pref 
                            ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                            : 'border-white/5 bg-gray-900/35 text-gray-400 hover:bg-gray-800/40'
                        }`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Target Body Type */}
                <div>
                  <label className="block text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-2.5">Target Body Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['lean', 'athletic', 'muscular', 'toned'].map((type) => (
                      <button
                        key={type}
                        onClick={() => handleInputChange('targetBodyType', type)}
                        className={`py-2 px-3 rounded-lg border text-center text-xs font-semibold capitalize transition-all duration-300 ${
                          formData.targetBodyType === type 
                            ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                            : 'border-white/5 bg-gray-900/35 text-gray-400 hover:bg-gray-800/40'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="mt-8 flex justify-between items-center">
              <button
                type="button"
                onClick={handleBackStep}
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold bg-white/5 border border-white/10 hover:bg-white/10 text-gray-300 transition-all active:scale-95"
              >
                <ArrowLeft className="w-4 h-4 text-gray-300" />
                Back
              </button>

              <button
                type="button"
                onClick={handleCalculate}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-gray-950 shadow-lg shadow-indigo-500/25 disabled:opacity-50 transition-all duration-300 active:scale-95"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 text-gray-950 animate-spin" />
                    Calculating Metrics...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-gray-950" />
                    Generate Routine
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* --- LAYER 3: VITALITY PORTAL (DASHBOARD) --- */}
        {step === 3 && results && (
          <div className="w-full space-y-6 animate-fade-in">
            
            {/* Header Dashboard Profile Banner */}
            <div className="w-full glass-panel rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <User className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold tracking-tight text-white capitalize">{formData.name}</h2>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-cyan-500/30 text-cyan-400 bg-cyan-500/10 font-bold uppercase tracking-wider">
                      {formData.targetBodyType} Profile
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formData.age}y • {formData.height}cm • {formData.weight}kg • Gender: {formData.gender}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-gray-400">
                <div className="px-3 py-2 rounded-xl bg-gray-900/50 border border-white/5">
                  Goal: <span className="text-white font-bold capitalize">{formData.goal.replace('_', ' ')}</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-gray-900/50 border border-white/5">
                  Dietary: <span className="text-white font-bold capitalize">{formData.dietaryPreference}</span>
                </div>
              </div>
            </div>

            {/* Vitality Summary Stats (BMI, Body Fat, Caloric Target) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* BMI Card */}
              <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">BMI Profile</span>
                  <Scale className="w-4 h-4 text-indigo-400" />
                </div>
                
                <div className="text-center py-2">
                  <div className="text-4xl font-extrabold tracking-tight text-white mb-1">
                    {results.bmi}
                  </div>
                  <div className={`inline-block text-[11px] px-2.5 py-1 rounded-full font-bold border ${getBmiCategory(results.bmi).color}`}>
                    {getBmiCategory(results.bmi).label}
                  </div>
                </div>

                <div className="mt-4 border-t border-white/5 pt-3">
                  <p className="text-[11px] text-gray-400 leading-relaxed font-medium">
                    {results.feedback?.bmi_analysis}
                  </p>
                </div>
              </div>

              {/* Body Fat Card */}
              <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Body Fat Percentage</span>
                  <Award className="w-4 h-4 text-pink-400" />
                </div>

                <div className="text-center py-2">
                  <div className="text-4xl font-extrabold tracking-tight text-white mb-2">
                    {results.body_fat_pct}%
                  </div>
                  
                  {/* Progress bar visualizer */}
                  <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-pink-500 rounded-full" 
                      style={{ width: `${Math.min(results.body_fat_pct * 2.5, 100)}%` }} 
                    />
                  </div>
                </div>

                <div className="mt-4 border-t border-white/5 pt-3">
                  <p className="text-[11px] text-gray-400 leading-relaxed font-medium">
                    {results.feedback?.body_fat_analysis}
                  </p>
                </div>
              </div>

              {/* Caloric Target Card */}
              <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Caloric Guidelines</span>
                  <Flame className="w-4 h-4 text-emerald-400 animate-pulse" />
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-medium">BMR (Metabolic Floor)</span>
                    <span className="text-sm font-bold text-gray-300">{results.bmr_kcal} kcal</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-medium">TDEE (Total Burn)</span>
                    <span className="text-sm font-bold text-gray-300">{results.tdee_kcal} kcal</span>
                  </div>
                  
                  <div className="border-t border-white/5 pt-3 flex justify-between items-center">
                    <span className="text-xs font-bold text-indigo-300">Daily Calorie Target</span>
                    <span className="text-xl font-black text-emerald-400 tracking-wide">{results.daily_caloric_target_kcal} kcal</span>
                  </div>
                </div>

                <div className="mt-3 text-[10px] text-gray-500 text-center font-medium">
                  Optimized based on {results.macro_split?.split_name.split(' (')[0]}
                </div>
              </div>

            </div>

            {/* Macros & Meal Plan Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Macro Pie Chart / Progress bars (LHS) */}
              <div className="lg:col-span-4 glass-panel rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-wider mb-4">Macronutrient Budget</h3>
                  <p className="text-[11px] text-gray-400 mb-6 leading-relaxed">
                    {results.macro_split?.split_name}
                  </p>
                </div>

                <div className="space-y-5">
                  {/* Protein */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-indigo-300">Protein (Build)</span>
                      <span className="text-white">{results.macro_split?.protein_grams}g ({results.macro_split?.protein_pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-gray-900 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${results.macro_split?.protein_pct}%` }} />
                    </div>
                  </div>

                  {/* Carbs */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-cyan-400">Carbs (Energy)</span>
                      <span className="text-white">{results.macro_split?.carb_grams}g ({results.macro_split?.carb_pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-gray-900 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${results.macro_split?.carb_pct}%` }} />
                    </div>
                  </div>

                  {/* Fats */}
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-pink-400">Fats (Vitality)</span>
                      <span className="text-white">{results.macro_split?.fat_grams}g ({results.macro_split?.fat_pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-gray-900 rounded-full overflow-hidden">
                      <div className="h-full bg-pink-500 rounded-full" style={{ width: `${results.macro_split?.fat_pct}%` }} />
                    </div>
                  </div>
                </div>

                {/* Hydration Suggestions */}
                <div className="mt-6 border-t border-white/5 pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Droplet className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Hydration Tracker</span>
                    </div>
                    <span className="text-xs font-bold text-gray-300">{waterCups} / 12 cups</span>
                  </div>
                  
                  <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-gray-950/40 border border-white/5">
                    <span className="text-[10px] text-gray-400 leading-normal max-w-[160px]">
                      Target: 3-4 liters daily. Track each cup of water you consume.
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button 
                        onClick={() => setWaterCups(prev => Math.max(0, prev - 1))}
                        className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-xs font-bold border border-white/10 active:scale-95"
                      >
                        <Minus className="w-3 h-3 text-gray-300" />
                      </button>
                      <button 
                        onClick={() => setWaterCups(prev => Math.min(24, prev + 1))}
                        className="w-7 h-7 rounded-lg bg-indigo-500 hover:bg-indigo-600 flex items-center justify-center text-xs font-bold text-gray-950 active:scale-95"
                      >
                        <Plus className="w-3 h-3 text-gray-950" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Meal Plan Daily Calendar (RHS) */}
              <div className="lg:col-span-8 glass-panel rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Calendar className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-wider">Suggested Nutrition Calendar</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {results.meal_guide?.map((meal, index) => (
                      <div key={index} className="p-4 rounded-xl bg-gray-900/35 border border-white/5 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-xs px-2.5 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 font-bold tracking-wide">
                              {meal.meal_name}
                            </span>
                            <span className="text-xs font-bold text-emerald-400">{meal.calories} kcal</span>
                          </div>
                          <p className="text-[11px] text-gray-300 leading-relaxed font-medium mb-3">
                            {meal.description}
                          </p>
                        </div>
                        <div className="flex gap-4 border-t border-white/5 pt-2 text-[10px] text-gray-400 font-semibold">
                          <span>P: <strong className="text-gray-200">{meal.protein_g}g</strong></span>
                          <span>C: <strong className="text-gray-200">{meal.carbs_g}g</strong></span>
                          <span>F: <strong className="text-gray-200">{meal.fat_g}g</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Calculations optimized for <strong>{formData.dietaryPreference}</strong> preference.</span>
                  </div>
                  <span className="text-[10px] bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 font-bold uppercase text-indigo-300">
                    Scientific Ratio Allocation
                  </span>
                </div>
              </div>

            </div>

            {/* Exercise Guide */}
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-wider">Dynamic Weekly Training Guide</h3>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5 font-medium max-w-2xl">
                    Focus: {results.workout_routine?.focus}
                  </p>
                </div>

                {/* Day selector tabs */}
                <div className="flex flex-wrap gap-1">
                  {results.workout_routine?.schedule?.map((item) => (
                    <button
                      key={item.day}
                      onClick={() => { setActiveDay(item.day); setActiveExerciseIdx(0); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                        activeDay === item.day
                          ? 'bg-indigo-500 text-gray-950 shadow-md font-bold'
                          : 'bg-white/5 border border-white/5 text-gray-400 hover:bg-white/10 hover:text-gray-300'
                      }`}
                    >
                      {item.day.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Workout details tab pane */}
              <div className="p-5 rounded-2xl bg-gray-900/35 border border-white/5 animate-fade-in">
                {results.workout_routine?.schedule?.map((item) => {
                  if (item.day !== activeDay) return null;
                  const isRest = item.workout.toLowerCase().includes('rest');
                  return (
                    <div key={item.day} className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-black uppercase text-indigo-400 tracking-wider">
                          Training Schedule for {item.day}
                        </span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-lg font-bold border uppercase tracking-wider ${
                          isRest ? 'text-amber-400 border-amber-400/20 bg-amber-400/10' : 'text-emerald-400 border-emerald-400/20 bg-emerald-400/10'
                        }`}>
                          {isRest ? 'Recovery Phase' : 'Active Phase'}
                        </span>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-lg font-bold text-white">{item.workout}</h4>
                        
                        {isRest || !item.exercises || item.exercises.length === 0 ? (
                          <div className="p-5 rounded-xl bg-gray-950/40 border border-white/5 text-sm text-gray-400">
                            {item.details}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            {/* Exercise Playlist / Tabs */}
                            <div className="lg:col-span-4 space-y-2">
                              <h5 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest px-1">Exercises Playlist</h5>
                              <div className="flex flex-col gap-1.5">
                                {item.exercises.map((ex, exIdx) => (
                                  <button
                                    key={exIdx}
                                    onClick={() => setActiveExerciseIdx(exIdx)}
                                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-300 flex items-center justify-between ${
                                      activeExerciseIdx === exIdx
                                        ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg'
                                        : 'border-white/5 bg-gray-950/40 text-gray-400 hover:bg-gray-800/40 hover:text-gray-300'
                                    }`}
                                  >
                                    <div>
                                      <span className="font-semibold text-sm block text-white">{ex.name}</span>
                                      <span className="text-[10px] text-indigo-300/80">{ex.sets_reps}</span>
                                    </div>
                                    <ChevronRight className={`w-4 h-4 transition-transform ${activeExerciseIdx === exIdx ? 'text-indigo-400 translate-x-0.5' : 'text-gray-600'}`} />
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Active Exercise Detail Display */}
                            {item.exercises[activeExerciseIdx] && (
                              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch bg-gray-950/20 border border-white/5 rounded-2xl p-5">
                                {/* Left Side: Steps & Info */}
                                <div className="flex flex-col justify-between space-y-4">
                                  <div>
                                    <div className="mb-3">
                                      <h4 className="text-base font-black text-white">{item.exercises[activeExerciseIdx].name}</h4>
                                      <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">{item.exercises[activeExerciseIdx].target}</p>
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <h5 className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Step-By-Step Practice</h5>
                                      <ol className="space-y-2.5">
                                        {item.exercises[activeExerciseIdx].steps.map((stepText, idx) => (
                                          <li key={idx} className="flex gap-2.5 text-xs text-gray-300">
                                            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-[9px] font-bold text-indigo-400">
                                              {idx + 1}
                                            </span>
                                            <span className="leading-relaxed">{stepText}</span>
                                          </li>
                                        ))}
                                      </ol>
                                    </div>
                                  </div>

                                  <div className="p-3 rounded-lg bg-indigo-500/5 border border-indigo-500/10 text-[10px] text-indigo-300 font-semibold uppercase tracking-wider text-center">
                                    Target Dosage: {item.exercises[activeExerciseIdx].sets_reps}
                                  </div>
                                </div>

                                {/* Right Side: Video / Form Guide */}
                                <div className="flex flex-col space-y-3">
                                  {/* Media Toggle Tabs */}
                                  <div className="grid grid-cols-2 gap-1 bg-gray-900/60 p-1 rounded-xl border border-white/5">
                                    <button
                                      type="button"
                                      onClick={() => setMediaTab('video')}
                                      className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                        mediaTab === 'video'
                                          ? 'bg-indigo-500 text-gray-950 shadow-md font-bold'
                                          : 'text-gray-400 hover:text-gray-200'
                                      }`}
                                    >
                                      <Play className="w-3.5 h-3.5" />
                                      Video Training
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setMediaTab('form')}
                                      className={`py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                        mediaTab === 'form'
                                          ? 'bg-indigo-500 text-gray-950 shadow-md font-bold'
                                          : 'text-gray-400 hover:text-gray-200'
                                      }`}
                                    >
                                      <Image className="w-3.5 h-3.5" />
                                      Form Guide
                                    </button>
                                  </div>

                                  {/* Media Viewer Frame */}
                                  <div className="flex-1 min-h-[200px] flex items-center justify-center">
                                    {mediaTab === 'video' ? (
                                      <div className="relative w-full h-full min-h-[200px] rounded-xl overflow-hidden border border-white/10 bg-black shadow-inner">
                                        <iframe
                                          src={`https://www.youtube.com/embed/${item.exercises[activeExerciseIdx].video_id}?autoplay=0&mute=1&rel=0`}
                                          title={`${item.exercises[activeExerciseIdx].name} Video Tutorial`}
                                          className="absolute top-0 left-0 w-full h-full border-0"
                                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                          allowFullScreen
                                        />
                                      </div>
                                    ) : (
                                      <div className="w-full h-full min-h-[200px] rounded-xl border border-indigo-500/15 bg-gray-950/40 p-4 flex flex-col items-center justify-center text-center relative overflow-hidden group">
                                        <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                        <img 
                                          src={getWorkoutImage(item.exercises[activeExerciseIdx].name, item.exercises[activeExerciseIdx].steps.join(' ')).img} 
                                          alt="Exercise Form Guide" 
                                          className="h-32 object-contain mb-2 hover:scale-105 transition-transform duration-500 filter drop-shadow-[0_0_15px_rgba(99,102,241,0.2)]"
                                        />
                                        <div className="text-[9px] uppercase font-black text-indigo-300 tracking-wider">
                                          {getWorkoutImage(item.exercises[activeExerciseIdx].name, item.exercises[activeExerciseIdx].steps.join(' ')).name.split(' Guide')[0]}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 text-xs text-gray-500">
                        <Heart className="w-4 h-4 text-rose-500/70" />
                        <span>Keep strict posture, control breathing, and stay hydrated during workouts.</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="w-full border-t border-white/5 py-4 px-6 text-center text-xs text-gray-500 z-10">
        <p>© 2026 Vitality.ai Metrics Portal. Created with Vite, React, and Tailwind CSS.</p>
      </footer>
    </div>
  );
}
