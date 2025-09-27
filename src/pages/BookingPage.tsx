import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, Clock, Video, Star, MapPin, Award, 
  Filter, Search, ChevronLeft, ChevronRight, User,
  CheckCircle, CreditCard, Shield, Heart, Phone,
  MessageSquare, ArrowLeft, ArrowRight, X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import toast from 'react-hot-toast';
import { trackPayment, trackSessionStart } from '../utils/analyticsManager';

interface Therapist {
  id: string;
  name: string;
  title: string;
  specialization: string[];
  experience: number;
  rating: number;
  reviewCount: number;
  hourlyRate: number;
  location: string;
  avatar: string;
  verified: boolean;
  nextAvailable: string;
  bio: string;
  languages: string[];
}

interface BookingStep {
  step: number;
  title: string;
  description: string;
}

function BookingPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [currentStep, setCurrentStep] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSpecialization, setFilterSpecialization] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [therapists, setTherapists] = useState<Therapist[]>([
    {
      id: '1',
      name: 'Dr. Sarah Smith',
      title: 'Clinical Psychologist',
      specialization: ['Cognitive Behavioral Therapy', 'Anxiety Disorders', 'Depression'],
      experience: 8,
      rating: 4.8,
      reviewCount: 127,
      hourlyRate: 120,
      location: 'Online',
      avatar: 'https://images.pexels.com/photos/5327580/pexels-photo-5327580.jpeg?auto=compress&cs=tinysrgb&w=150',
      verified: true,
      nextAvailable: 'Today, 2:00 PM',
      bio: 'Experienced therapist specializing in CBT with a passion for helping patients overcome anxiety and depression.',
      languages: ['English', 'Spanish']
    }
  ]);

  useEffect(() => {
    // Load available therapists from localStorage
    const availableTherapists = JSON.parse(localStorage.getItem('mindcare_therapists') || '[]');
    if (availableTherapists.length > 0) {
      setTherapists(availableTherapists);
    }
  }, []);

  const bookingSteps: BookingStep[] = [
    { step: 1, title: 'Select Therapist', description: 'Choose from our verified professionals' },
    { step: 2, title: 'Choose Date & Time', description: 'Pick your preferred session slot' },
    { step: 3, title: 'Payment', description: 'Secure payment processing' }
  ];

  const availableTimes = [
    '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'
  ];

  const generateAvailableDates = () => {
    const dates = [];
    const today = new Date();
    for (let i = 1; i <= 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      dates.push(date.toISOString().split('T')[0]);
    }
    return dates;
  };

  const availableDates = generateAvailableDates();

  const filteredTherapists = therapists.filter(therapist => {
    const matchesSearch = therapist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         therapist.specialization.some(spec => spec.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesSpecialization = !filterSpecialization || 
                                 therapist.specialization.some(spec => spec.toLowerCase().includes(filterSpecialization.toLowerCase()));
    return matchesSearch && matchesSpecialization;
  });

  const handleTherapistSelect = (therapist: Therapist) => {
    setSelectedTherapist(therapist);
    setCurrentStep(2);
  };

  const handleDateTimeSelect = () => {
    if (!selectedDate || !selectedTime) {
      toast.error('Please select both date and time');
      return;
    }
    setCurrentStep(3);
  };

  const handlePayment = async () => {
    if (!selectedTherapist || !selectedDate || !selectedTime) {
      toast.error('Missing booking information');
      return;
    }

    setIsProcessingPayment(true);

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Create booking after successful payment
      const newBooking = {
        id: Date.now().toString(),
        patientId: user?.id,
        patientName: user?.name,
        patientEmail: user?.email,
        therapistId: selectedTherapist.id,
        therapistName: selectedTherapist.name,
        date: selectedDate,
        time: selectedTime,
        duration: 60,
        amount: `$${selectedTherapist.hourlyRate}`,
        status: 'pending_confirmation',
        sessionType: 'video',
        createdAt: new Date().toISOString(),
        notes: `Video therapy session with ${selectedTherapist.name}`
      };

      // Save booking to localStorage
      const existingBookings = JSON.parse(localStorage.getItem('mindcare_bookings') || '[]');
      const updatedBookings = [...existingBookings, newBooking];
      localStorage.setItem('mindcare_bookings', JSON.stringify(updatedBookings));

      // Track payment and session start in analytics
      trackPayment({
        patientId: user?.id,
        therapistId: selectedTherapist.id,
        amount: `$${selectedTherapist.hourlyRate}`,
        sessionType: 'video'
      });

      trackSessionStart({
        patientId: user?.id,
        therapistId: selectedTherapist.id,
        sessionType: 'video',
        duration: 60
      });

      // Dispatch custom event for real-time updates
      window.dispatchEvent(new CustomEvent('mindcare-data-updated'));

      toast.success('Payment successful! Your session has been booked.');
      
      // Reset booking flow
      setShowBookingModal(false);
      setCurrentStep(1);
      setSelectedTherapist(null);
      setSelectedDate('');
      setSelectedTime('');
      
    } catch (error) {
      toast.error('Payment failed. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const nextStep = () => {
    if (currentStep === 1 && selectedTherapist) {
      setCurrentStep(2);
    } else if (currentStep === 2 && selectedDate && selectedTime) {
      setCurrentStep(3);
    }
  };

  const previousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const resetBooking = () => {
    setCurrentStep(1);
    setSelectedTherapist(null);
    setSelectedDate('');
    setSelectedTime('');
    setShowBookingModal(false);
  };

  return (
    <div className={`h-screen flex flex-col ${
      theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-blue-50 to-teal-50'
    }`}>
      <div className="flex-1 overflow-y-auto p-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4"
        >
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            Video Therapy Sessions
          </h1>
          <p className={`text-base ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Connect with licensed therapists through secure, encrypted video calls
          </p>
        </motion.div>

        {/* Booking Steps */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`mb-4 p-4 rounded-xl shadow-lg ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            {bookingSteps.map((step, index) => (
              <div key={step.step} className="flex items-center">
                <div className={`flex items-center space-x-3 ${
                  index < bookingSteps.length - 1 ? 'flex-1' : ''
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                    currentStep >= step.step
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                      : theme === 'dark'
                      ? 'bg-gray-700 text-gray-400'
                      : 'bg-gray-200 text-gray-600'
                  }`}>
                    {currentStep > step.step ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      step.step
                    )}
                  </div>
                  <div className="hidden md:block">
                    <h3 className={`font-semibold ${
                      currentStep >= step.step
                        ? theme === 'dark' ? 'text-white' : 'text-gray-800'
                        : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {step.title}
                    </h3>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {step.description}
                    </p>
                  </div>
                </div>
                {index < bookingSteps.length - 1 && (
                  <div className={`hidden md:block w-16 h-0.5 mx-4 ${
                    currentStep > step.step
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500'
                      : theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
            >
              {/* Search and Filter */}
              <div className={`mb-4 p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`} />
                    <input
                      type="text"
                      placeholder="Search therapists by name or specialization..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white'
                          : 'bg-white border-gray-300 text-gray-900'
                      } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                    />
                  </div>
                  <select
                    value={filterSpecialization}
                    onChange={(e) => setFilterSpecialization(e.target.value)}
                    className={`px-4 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  >
                    <option value="">All Specializations</option>
                    <option value="anxiety">Anxiety Disorders</option>
                    <option value="depression">Depression</option>
                    <option value="trauma">Trauma Therapy</option>
                    <option value="couples">Couples Therapy</option>
                    <option value="family">Family Therapy</option>
                  </select>
                </div>
              </div>

              {/* Therapists Grid */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTherapists.map((therapist, index) => (
                  <motion.div
                    key={therapist.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -5, scale: 1.02 }}
                    className={`p-4 rounded-xl shadow-lg cursor-pointer transition-all duration-300 ${
                      selectedTherapist?.id === therapist.id
                        ? 'ring-2 ring-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : theme === 'dark' ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:shadow-xl'
                    }`}
                    onClick={() => handleTherapistSelect(therapist)}
                  >
                    <div className="flex items-start space-x-4 mb-4">
                      <div className="relative">
                        <img
                          src={therapist.avatar}
                          alt={therapist.name}
                          className="w-16 h-16 rounded-full object-cover"
                        />
                        {therapist.verified && (
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className={`text-lg font-semibold ${
                          theme === 'dark' ? 'text-white' : 'text-gray-800'
                        }`}>
                          {therapist.name}
                        </h3>
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {therapist.title}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <div className="flex items-center space-x-1">
                            <Star className="w-4 h-4 text-yellow-400 fill-current" />
                            <span className={`text-sm font-medium ${
                              theme === 'dark' ? 'text-white' : 'text-gray-800'
                            }`}>
                              {therapist.rating}
                            </span>
                            <span className={`text-sm ${
                              theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                            }`}>
                              ({therapist.reviewCount})
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="flex flex-wrap gap-1">
                        {therapist.specialization.slice(0, 2).map((spec, idx) => (
                          <span
                            key={idx}
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              theme === 'dark' ? 'bg-purple-900/50 text-purple-300' : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <Award className="w-4 h-4 text-blue-500" />
                        <span className={`text-sm ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          {therapist.experience} years exp.
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`text-lg font-bold text-green-600`}>
                          ${therapist.hourlyRate}
                        </span>
                        <span className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          /hour
                        </span>
                      </div>
                    </div>

                    <p className={`text-sm mb-4 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      {therapist.bio.substring(0, 100)}...
                    </p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4 text-green-500" />
                        <span className={`text-sm text-green-600 font-medium`}>
                          {therapist.nextAvailable}
                        </span>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-300 font-medium"
                      >
                        Select
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {currentStep === 2 && selectedTherapist && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="mb-6">
                <h3 className={`text-xl font-semibold mb-2 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Schedule with {selectedTherapist.name}
                </h3>
                <p className={`text-sm ${
                  theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Choose your preferred date and time for the session
                </p>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Date Selection */}
                <div>
                  <h4 className={`text-lg font-semibold mb-3 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    Select Date
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {availableDates.slice(0, 8).map((date) => (
                      <motion.button
                        key={date}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedDate(date)}
                        className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                          selectedDate === date
                            ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                            : theme === 'dark'
                            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {new Date(date).toLocaleDateString('en-US', { 
                          weekday: 'short', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Time Selection */}
                <div>
                  <h4 className={`text-lg font-semibold mb-3 ${
                    theme === 'dark' ? 'text-white' : 'text-gray-800'
                  }`}>
                    Select Time
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {availableTimes.map((time) => (
                      <motion.button
                        key={time}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedTime(time)}
                        className={`p-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                          selectedTime === time
                            ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                            : theme === 'dark'
                            ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {time}
                      </motion.button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between mt-6">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={previousStep}
                  className={`px-6 py-3 rounded-xl font-medium ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Back
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDateTimeSelect}
                  disabled={!selectedDate || !selectedTime}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-medium hover:from-purple-600 hover:to-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
                >
                  Proceed to Payment
                </motion.button>
              </div>
            </motion.div>
          )}

          {currentStep === 3 && selectedTherapist && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <h3 className={`text-xl font-semibold mb-6 ${
                theme === 'dark' ? 'text-white' : 'text-gray-800'
              }`}>
                Payment
              </h3>

              {/* Booking Summary */}
              <div className={`p-4 rounded-lg mb-6 ${
                theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <h4 className={`font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Session with {selectedTherapist.name}
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Date & Time:
                    </span>
                    <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                      {new Date(selectedDate).toLocaleDateString()} at {selectedTime}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Duration:
                    </span>
                    <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                      60 minutes
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Session Fee:
                    </span>
                    <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                      ${selectedTherapist.hourlyRate}
                    </span>
                  </div>
                  <div className="border-t border-gray-300 dark:border-gray-600 pt-2 mt-2">
                    <div className="flex justify-between font-semibold">
                      <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                        Total:
                      </span>
                      <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                        ${selectedTherapist.hourlyRate}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="mb-6">
                <h4 className={`font-semibold mb-3 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Payment Method
                </h4>
                <div className={`p-4 rounded-lg border-2 border-dashed ${
                  theme === 'dark' ? 'border-gray-600 bg-gray-700/50' : 'border-gray-300 bg-gray-50'
                }`}>
                  <div className="flex items-center space-x-3">
                    <CreditCard className="w-6 h-6 text-purple-500" />
                    <div>
                      <p className={`font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-800'
                      }`}>
                        Secure Payment Processing
                      </p>
                      <p className={`text-sm ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        Your payment information is encrypted and secure
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security Notice */}
              <div className={`p-4 rounded-lg mb-6 ${
                theme === 'dark' ? 'bg-green-900/20 border border-green-800' : 'bg-green-50 border border-green-200'
              }`}>
                <div className="flex items-center space-x-3">
                  <Shield className="w-5 h-5 text-green-500" />
                  <div>
                    <p className={`text-sm font-medium ${
                      theme === 'dark' ? 'text-green-300' : 'text-green-800'
                    }`}>
                      Secure & Confidential
                    </p>
                    <p className={`text-xs ${
                      theme === 'dark' ? 'text-green-400' : 'text-green-700'
                    }`}>
                      All sessions are HIPAA compliant and fully encrypted
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={previousStep}
                  className={`px-6 py-3 rounded-xl font-medium ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Back
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handlePayment}
                  disabled={isProcessingPayment}
                  className="px-6 py-3 bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-xl font-medium hover:from-green-600 hover:to-teal-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center space-x-2"
                >
                  {isProcessingPayment ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                      />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Pay ${selectedTherapist.hourlyRate}</span>
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default BookingPage;