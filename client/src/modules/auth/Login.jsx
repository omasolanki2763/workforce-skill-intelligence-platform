import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  validateEmail,
  validatePassword,
  preventPasswordCopyPaste,
  validateMobile,
  validatePasswordRequirements
} from '../../utils/validations';
import { authAPI, deptHeadAPI, departmentAPI } from '../../utils/api';
import { toast } from 'react-hot-toast';
import {
  FaEye,
  FaEyeSlash,
  FaUser,
  FaLock,
  FaEnvelope,
  FaCheck,
  FaTimes,
  FaInfoCircle,
  FaArrowLeft,
  FaSyncAlt,
  FaKey,
  FaPhone,
  FaAt,
  FaCheckCircle,
  FaTimesCircle,
  FaBuilding,
  FaUserTie
} from 'react-icons/fa';

// Custom hook for debouncing
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

const Login = () => {
  const navigate = useNavigate();
  const { login, checkAuth } = useAuth();
  const [mode, setMode] = useState('login'); // 'login', 'forgot-password', 'verify-otp', 'reset-password', 'forgot-email', 'depthead-login', 'depthead-signup'

  // Login form state
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    department: ''
  });

  // Departments state for DeptHead signup
  const [departments, setDepartments] = useState([]);

  // Forgot password state
  const [forgotPasswordData, setForgotPasswordData] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
    resetToken: ''
  });

  // Forgot email state
  const [forgotEmailData, setForgotEmailData] = useState({
    mobile: '',
    countryCode: '+91'
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [fieldTouched, setFieldTouched] = useState({
    email: false,
    password: false,
    mobile: false,
    otp: false,
    newPassword: false,
    confirmPassword: false,
    username: false,
    department: false
  });
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordRequirements, setPasswordRequirements] = useState({
    minLength: false,
    hasUpperCase: false,
    hasLowerCase: false,
    hasNumber: false,
    hasSpecialChar: false,
    noCommonPatterns: false,
    noRepeatingChars: false
  });
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [resendAttempts, setResendAttempts] = useState(0);
  const [requiresVerification, setRequiresVerification] = useState(false);
  const [forgotEmailSuccess, setForgotEmailSuccess] = useState(false);
  const [recoveredEmail, setRecoveredEmail] = useState('');
  const [canResendOtp, setCanResendOtp] = useState(true);

  // Security Pin State
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinValue, setPinValue] = useState('');
  const [pinLockoutUntil, setPinLockoutUntil] = useState(parseInt(localStorage.getItem('deptHeadLockoutUntil') || '0'));
  const [pinFailCount, setPinFailCount] = useState(parseInt(localStorage.getItem('deptHeadFailCount') || '0'));

  // Country code options for phone number
  const countryCodes = [
    { value: '+91', label: '+91 (India)', flag: '🇮🇳' },
    { value: '+1', label: '+1 (USA/Canada)', flag: '🇺🇸' },
    { value: '+44', label: '+44 (UK)', flag: '🇬🇧' },
    { value: '+61', label: '+61 (Australia)', flag: '🇦🇺' },
    { value: '+49', label: '+49 (Germany)', flag: '🇩🇪' },
    { value: '+33', label: '+33 (France)', flag: '🇫🇷' },
    { value: '+81', label: '+81 (Japan)', flag: '🇯🇵' },
    { value: '+86', label: '+86 (China)', flag: '🇨🇳' },
  ];

  const validateField = useCallback(async (name, value) => {
    switch (name) {
      case 'email':
        return validateEmail(value);
      case 'password':
        const error = validatePassword(value, false);
        calculatePasswordStrength(value);
        validatePasswordRequirementsList(value);
        return error;
      case 'otp':
        if (!value) return 'OTP is required';
        if (!/^\d{6}$/.test(value)) return 'OTP must be 6 digits';
        return '';
      case 'username':
        return !value ? 'Username is required' : value.length < 3 ? 'Username must be at least 3 characters' : '';
      case 'department':
        return !value ? 'Department is required' : '';
      case 'newPassword':
        const newPasswordError = validatePassword(value, true);
        validatePasswordRequirementsList(value);
        return newPasswordError;
      case 'confirmPassword':
        if (!value) return 'Please confirm your password';
        if (value !== forgotPasswordData.newPassword) return 'Passwords do not match';
        return '';
      case 'mobile':
        return validateMobile(value, forgotEmailData.countryCode);
      default:
        return '';
    }
  }, [forgotPasswordData.newPassword, forgotEmailData.countryCode]);

  const debouncedFormData = useDebounce(formData, 500);
  const debouncedForgotPasswordData = useDebounce(forgotPasswordData, 500);
  const debouncedForgotEmailData = useDebounce(forgotEmailData, 500);

  useEffect(() => {
    const validateFormLive = async () => {
      const newErrors = {};

      if (mode === 'login') {
        for (const [field, value] of Object.entries(debouncedFormData)) {
          if (field === 'email' || field === 'password') {
            if (fieldTouched[field] || value) {
              newErrors[field] = await validateField(field, value);
            }
          }
        }
      } else if (mode === 'depthead-login') {
        // Only validate email format; skip strict password validation for dept head login
        if (fieldTouched.email || debouncedFormData.email) {
          newErrors.email = await validateField('email', debouncedFormData.email);
        }
        // No password validation — just check non-empty at submit time
      } else if (mode === 'depthead-signup') {
        for (const [field, value] of Object.entries(debouncedFormData)) {
          if (fieldTouched[field] || value) {
            newErrors[field] = await validateField(field, value);
          }
        }
      } else if (mode === 'forgot-password') {
        if (fieldTouched.email || forgotPasswordData.email) {
          newErrors.email = await validateField('email', forgotPasswordData.email);
        }
      } else if (mode === 'verify-otp') {
        if (fieldTouched.otp || forgotPasswordData.otp) {
          newErrors.otp = await validateField('otp', forgotPasswordData.otp);
        }
      } else if (mode === 'reset-password') {
        if (fieldTouched.newPassword || forgotPasswordData.newPassword) {
          newErrors.newPassword = await validateField('newPassword', forgotPasswordData.newPassword);
        }
        if (fieldTouched.confirmPassword || forgotPasswordData.confirmPassword) {
          newErrors.confirmPassword = await validateField('confirmPassword', forgotPasswordData.confirmPassword);
        }
      } else if (mode === 'forgot-email') {
        if (fieldTouched.mobile || forgotEmailData.mobile) {
          newErrors.mobile = await validateField('mobile', forgotEmailData.mobile);
        }
      }

      const filteredErrors = Object.fromEntries(
        Object.entries(newErrors).filter(([_, error]) => error !== '')
      );

      setErrors(prevErrors => {
        if (JSON.stringify(prevErrors) !== JSON.stringify(filteredErrors)) {
          return filteredErrors;
        }
        return prevErrors;
      });
    };

    validateFormLive();
  }, [debouncedFormData, debouncedForgotPasswordData, debouncedForgotEmailData, fieldTouched, validateField, mode]);

  // Countdown timer for OTP
  useEffect(() => {
    let timer;
    if (otpCountdown > 0) {
      timer = setTimeout(() => setOtpCountdown(otpCountdown - 1), 1000);
    } else if (otpCountdown === 0 && mode === 'verify-otp') {
      setCanResendOtp(true);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [otpCountdown, mode]);

  // Reset canResendOtp when switching modes
  useEffect(() => {
    if (mode === 'verify-otp' && otpCountdown === 0) {
      setCanResendOtp(true);
    }
  }, [mode, otpCountdown]);

  // Fetch departments for depthead signup
  useEffect(() => {
    if (mode === 'depthead-signup' && departments.length === 0) {
      departmentAPI.getAll()
        .then(res => setDepartments(res.data.data || []))
        .catch(console.error);
    }
  }, [mode, departments.length]);

  // Lock scroll when Pin Modal is open
  useEffect(() => {
    if (showPinModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showPinModal]);

  const calculatePasswordStrength = (password) => {
    if (!password) {
      setPasswordStrength(0);
      return;
    }

    let strength = 0;

    if (password.length >= 8) strength += 20;
    if (password.length >= 12) strength += 10;

    if (/[a-z]/.test(password)) strength += 15;
    if (/[A-Z]/.test(password)) strength += 15;
    if (/\d/.test(password)) strength += 15;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 15;

    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength += 5;
    if (/\d/.test(password) && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 5;

    if (/password|123456|qwerty/i.test(password)) strength = Math.max(0, strength - 30);
    if (/(.)\1{4,}/.test(password)) strength = Math.max(0, strength - 20);

    setPasswordStrength(Math.min(100, strength));
  };

  const validatePasswordRequirementsList = (password) => {
    if (!password) {
      setPasswordRequirements({
        minLength: false,
        hasUpperCase: false,
        hasLowerCase: false,
        hasNumber: false,
        hasSpecialChar: false,
        noCommonPatterns: false,
        noRepeatingChars: false
      });
      return;
    }

    const requirements = validatePasswordRequirements(password);
    setPasswordRequirements(requirements);
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength < 40) return 'bg-red-500';
    if (passwordStrength < 70) return 'bg-yellow-500';
    if (passwordStrength < 90) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength < 40) return 'Weak';
    if (passwordStrength < 70) return 'Fair';
    if (passwordStrength < 90) return 'Good';
    return 'Strong';
  };

  const handleTouch = (fieldName) => {
    setFieldTouched(prev => ({
      ...prev,
      [fieldName]: true
    }));
  };

  const handleBlur = (fieldName) => {
    setFieldTouched(prev => ({
      ...prev,
      [fieldName]: true
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    handleTouch(name);

    let newValue = value;

    if (name === 'email' || name === 'forgotEmail') {
      newValue = value.toLowerCase();
      newValue = newValue.replace(/[^a-zA-Z0-9$_.@\-]/g, '');

    } else if (name === 'otp') {
      newValue = value.replace(/\D/g, '').slice(0, 6);
    } else if (name === 'password' || name === 'newPassword' || name === 'confirmPassword') {
      newValue = value;
      if (name === 'password' || name === 'newPassword') {
        calculatePasswordStrength(newValue);
        validatePasswordRequirementsList(newValue);
      }
    } else if (name === 'mobile') {
      newValue = value.replace(/\D/g, '');

      if (newValue.startsWith('0')) {
        newValue = newValue.substring(1);
      }
    }

    if (mode === 'login' || mode === 'depthead-login' || mode === 'depthead-signup') {
      setFormData(prev => ({
        ...prev,
        [name]: newValue
      }));
    } else if (mode === 'forgot-email') {
      setForgotEmailData(prev => ({
        ...prev,
        [name]: newValue
      }));
    } else {
      setForgotPasswordData(prev => ({
        ...prev,
        [name]: newValue
      }));
    }
  };

  const handleEmailKeyDown = (e) => {
    const allowedChars = /[a-zA-Z0-9$_.@\-]/;

    if (e.ctrlKey || e.altKey || e.metaKey) {
      return;
    }

    if ([
      'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight',
      'ArrowUp', 'ArrowDown', 'Tab', 'Home', 'End'
    ].includes(e.key)) {
      return;
    }

    if (!allowedChars.test(e.key) && e.key.length === 1) {
      e.preventDefault();
      toast.error('Email can only contain letters, numbers, and: $ . _ - @');
    }

    if (e.key === '@' && e.target.value.includes('@')) {
      e.preventDefault();
      toast.error('Email can only contain one @ symbol');
    }

    if (e.key === ' ') {
      e.preventDefault();
      toast.error('Email cannot contain spaces');
    }
  };

  const handleEmailBlur = (e) => {
    const value = e.target.value.trim().toLowerCase();

    const cleanedValue = value.replace(/[^a-zA-Z0-9$_.@\-]/g, '');

    if (mode === 'login' || mode === 'depthead-login' || mode === 'depthead-signup') {
      setFormData(prev => ({
        ...prev,
        email: cleanedValue
      }));
    } else {
      setForgotPasswordData(prev => ({
        ...prev,
        email: cleanedValue
      }));
    }

    handleBlur('email');
  };

  const handleMobileKeyDown = (e) => {
    const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Home', 'End'];

    if (allowedKeys.includes(e.key)) {
      return;
    }

    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
      toast.error('Please enter only numbers');
    }
  };

  const handleMobileBlur = () => {
    const mobile = forgotEmailData.mobile;

    const cleanedMobile = mobile.replace(/\D/g, '');

    const finalMobile = cleanedMobile.replace(/^0+/, '');

    setForgotEmailData(prev => ({
      ...prev,
      mobile: finalMobile
    }));

    handleBlur('mobile');
  };

  const handlePinLinkClick = () => {
    const now = Date.now();
    if (pinLockoutUntil && pinLockoutUntil > now) {
      const remainingMs = pinLockoutUntil - now;
      const hours = Math.floor(remainingMs / (1000 * 60 * 60));
      const minutes = Math.ceil((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      const timeStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
      toast.error(`Too many attempts. Access restricted for ${timeStr}.`);
      return;
    }
    setShowPinModal(true);
    setPinValue('');
  };

  const handlePinSubmit = (e) => {
    e.preventDefault();
    const correctPin = '010204';

    if (pinValue === correctPin) {
      setPinFailCount(0);
      setPinLockoutUntil(0);
      localStorage.removeItem('deptHeadFailCount');
      localStorage.removeItem('deptHeadLockoutUntil');
      setShowPinModal(false);
      setMode('depthead-login');
      toast.success('Security Pin Verified');
    } else {
      const newFailCount = pinFailCount + 1;
      setPinFailCount(newFailCount);
      localStorage.setItem('deptHeadFailCount', newFailCount.toString());

      let lockoutMinutes = 0;
      if (newFailCount >= 5) {
        lockoutMinutes = 24 * 60; // 24 hours
      } else {
        lockoutMinutes = newFailCount * 5; // 5, 10, 15, 20...
      }

      const lockoutUntil = Date.now() + (lockoutMinutes * 60 * 1000);
      setPinLockoutUntil(lockoutUntil);
      localStorage.setItem('deptHeadLockoutUntil', lockoutUntil.toString());

      setShowPinModal(false);

      const timeStr = lockoutMinutes >= 60 ? `${lockoutMinutes / 60}h` : `${lockoutMinutes}m`;
      toast.error(`Incorrect Pin. Access locked for ${timeStr}.`);
    }
  };

  const isFieldValid = (fieldName, value) => {
    if (mode === 'login' || mode === 'depthead-login' || mode === 'depthead-signup') {
      return fieldTouched[fieldName] && formData[fieldName] && !errors[fieldName];
    } else if (mode === 'forgot-email') {
      return fieldTouched[fieldName] && value && !errors[fieldName];
    }
    return fieldTouched[fieldName] && value && !errors[fieldName];
  };

  const isFieldInvalid = (fieldName) => {
    return fieldTouched[fieldName] && errors[fieldName];
  };

  const handlePasswordCopy = (e) => {
    preventPasswordCopyPaste(e);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'login') {
      await handleLogin();
    } else if (mode === 'depthead-login') {
      await handleDeptheadLogin();
    } else if (mode === 'depthead-signup') {
      await handleDeptheadSignup();
    } else if (mode === 'forgot-password') {
      await handleForgotPassword();
    } else if (mode === 'verify-otp') {
      await handleVerifyOtp();
    } else if (mode === 'reset-password') {
      await handleResetPassword();
    } else if (mode === 'forgot-email') {
      await handleForgotEmail();
    }
  };

  const handleLogin = async () => {
    const allTouched = Object.keys(fieldTouched).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setFieldTouched(allTouched);

    const validationResults = await Promise.all([
      validateField('email', formData.email),
      validateField('password', formData.password)
    ]);

    const finalErrors = {
      email: validationResults[0],
      password: validationResults[1]
    };

    const filteredErrors = Object.fromEntries(
      Object.entries(finalErrors).filter(([_, error]) => error !== '')
    );

    setErrors(filteredErrors);

    if (Object.keys(filteredErrors).length > 0) {
      toast.error('Please fix validation errors');
      const firstErrorField = Object.keys(filteredErrors)[0];
      const element = document.querySelector(`[name="${firstErrorField}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => element.focus(), 300);
      }
      return;
    }

    setLoading(true);

    try {
      const result = await login(formData.email, formData.password);

      if (result && result.success) {
        setTimeout(() => {
          navigate('/home');
        }, 300);
      } else if (result && result.requiresVerification) {
        setRequiresVerification(true);
        setMode('verify-email');
        toast.error('Please verify your email first');
      }
    } catch (error) {
      console.error('Login error:', error);
    }

    setLoading(false);
  };

  const handleDeptheadLogin = async () => {
    setFieldTouched({ email: true, password: true });

    // Only validate email format; skip strict password validation for dept head login
    const emailError = await validateField('email', formData.email);
    const passwordError = !formData.password ? 'Password is required' : '';

    if (emailError || passwordError) {
      setErrors({ email: emailError, password: passwordError });
      toast.error('Please fix validation errors');
      return;
    }

    setLoading(true);
    try {
      const res = await deptHeadAPI.login(formData.email, formData.password);
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify({ ...res.data.deptHead, role: { name: 'DeptHead' } }));
        await checkAuth();
        toast.success('Department Head Login Successful');
        setTimeout(() => navigate('/dept-head-control'), 300);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  const handleDeptheadSignup = async () => {
    setFieldTouched({ email: true, password: true, username: true, department: true });

    const [eErr, pErr, uErr, dErr] = await Promise.all([
      validateField('email', formData.email),
      validateField('password', formData.password),
      validateField('username', formData.username),
      validateField('department', formData.department)
    ]);

    if (eErr || pErr || uErr || dErr) {
      setErrors({ email: eErr, password: pErr, username: uErr, department: dErr });
      toast.error('Please fix validation errors');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        department: formData.department
      };
      const res = await deptHeadAPI.signup(payload);
      if (res.data.success) {
        toast.success('Signup successful! Please login with your credentials.');
        setMode('depthead-login');
        setFormData(prev => ({ ...prev, password: '' }));
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Signup failed');
    }
    setLoading(false);
  };

  const handleForgotPassword = async () => {
    if (!forgotPasswordData.email) {
      setFieldTouched({ email: true });
      setErrors({ email: 'Email is required' });
      return;
    }

    const emailError = await validateField('email', forgotPasswordData.email);
    if (emailError) {
      setErrors({ email: emailError });
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.forgotPassword(forgotPasswordData.email);

      if (response.data.success) {
        toast.success('OTP sent to your email!');
        setMode('verify-otp');
        setOtpCountdown(300); // 5 minutes
        setResendAttempts(0);
        setCanResendOtp(false);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(errorMsg || 'Failed to send OTP');
    }

    setLoading(false);
  };

  const handleForgotEmail = async () => {
    if (!forgotEmailData.mobile) {
      setFieldTouched({ mobile: true });
      setErrors({ mobile: 'Mobile number is required' });
      return;
    }

    const mobileError = await validateField('mobile', forgotEmailData.mobile);
    if (mobileError) {
      setErrors({ mobile: mobileError });
      return;
    }

    setLoading(true);

    try {
      const fullMobileNumber = `${forgotEmailData.countryCode}${forgotEmailData.mobile}`;
      const response = await authAPI.forgotEmail(fullMobileNumber);

      if (response.data.success) {
        setForgotEmailSuccess(true);
        setRecoveredEmail(response.data.email);
        toast.success('Email sent to your registered email address!');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(errorMsg || 'Failed to retrieve email');

      if (error.response?.status === 404) {
        toast.error('No account found with this mobile number');
      }
    }

    setLoading(false);
  };

  const handleVerifyOtp = async () => {
    if (!forgotPasswordData.otp) {
      setFieldTouched({ otp: true });
      setErrors({ otp: 'OTP is required' });
      return;
    }

    const otpError = await validateField('otp', forgotPasswordData.otp);
    if (otpError) {
      setErrors({ otp: otpError });
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.verifyPasswordResetOtp(
        forgotPasswordData.email,
        forgotPasswordData.otp
      );

      if (response.data.success) {
        setForgotPasswordData(prev => ({
          ...prev,
          resetToken: response.data.resetToken
        }));
        toast.success('OTP verified! Set your new password');
        setMode('reset-password');
        setOtpCountdown(0);
        setCanResendOtp(true);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(errorMsg || 'OTP verification failed');

      if (error.response?.status === 429) {
        setMode('forgot-password');
        setForgotPasswordData(prev => ({ ...prev, otp: '' }));
      }
    }

    setLoading(false);
  };

  const handleResetPassword = async () => {
    const validationResults = await Promise.all([
      validateField('newPassword', forgotPasswordData.newPassword),
      validateField('confirmPassword', forgotPasswordData.confirmPassword)
    ]);

    const finalErrors = {
      newPassword: validationResults[0],
      confirmPassword: validationResults[1]
    };

    const filteredErrors = Object.fromEntries(
      Object.entries(finalErrors).filter(([_, error]) => error !== '')
    );

    setErrors(filteredErrors);

    if (Object.keys(filteredErrors).length > 0) {
      toast.error('Please fix validation errors');
      return;
    }

    setLoading(true);

    try {
      const response = await authAPI.resetPassword(
        forgotPasswordData.resetToken,
        forgotPasswordData.newPassword,
        forgotPasswordData.confirmPassword
      );

      if (response.data.success) {
        toast.success('Password reset successfully!');
        setMode('login');
        resetForgotPasswordForm();
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(errorMsg || 'Password reset failed');
    }

    setLoading(false);
  };

  const handleResendOtp = async () => {
    if (resendAttempts >= 3) {
      toast.error('Maximum resend attempts reached');
      return;
    }

    if (otpCountdown > 0) {
      toast.error(`Please wait ${otpCountdown} seconds before resending`);
      return;
    }

    if (!canResendOtp) {
      toast.error('Please wait before resending OTP');
      return;
    }

    setLoading(true);

    try {
      // FIXED: Use the correct API endpoint for resending password reset OTP
      // Assuming your API has a resendPasswordResetOtp endpoint
      const response = await authAPI.resendPasswordResetOtp(forgotPasswordData.email);

      if (response.data.success) {
        toast.success('New OTP sent!');
        setResendAttempts(prev => prev + 1);
        setOtpCountdown(300); // Reset to 5 minutes
        setCanResendOtp(false);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message;
      toast.error(errorMsg || 'Failed to resend OTP');

      // If no resendPasswordResetOtp endpoint exists, fall back to forgotPassword
      if (error.response?.status === 404 || errorMsg?.includes('not found')) {
        try {
          // Fallback: Use forgotPassword as resend mechanism
          const fallbackResponse = await authAPI.forgotPassword(forgotPasswordData.email);

          if (fallbackResponse.data.success) {
            toast.success('New OTP sent!');
            setResendAttempts(prev => prev + 1);
            setOtpCountdown(300);
            setCanResendOtp(false);
          }
        } catch (fallbackError) {
          const fallbackErrorMsg = fallbackError.response?.data?.message || fallbackError.message;
          toast.error(fallbackErrorMsg || 'Failed to resend OTP');
        }
      }
    }

    setLoading(false);
  };

  const resetForgotPasswordForm = () => {
    setForgotPasswordData({
      email: '',
      otp: '',
      newPassword: '',
      confirmPassword: '',
      resetToken: ''
    });
    setErrors({});
    setFieldTouched({});
    setResendAttempts(0);
    setOtpCountdown(0);
    setCanResendOtp(true);
    setPasswordStrength(0);
    setPasswordRequirements({
      minLength: false,
      hasUpperCase: false,
      hasLowerCase: false,
      hasNumber: false,
      hasSpecialChar: false,
      noCommonPatterns: false,
      noRepeatingChars: false
    });
  };

  const resetForgotEmailForm = () => {
    setForgotEmailData({
      mobile: '',
      countryCode: '+91'
    });
    setForgotEmailSuccess(false);
    setRecoveredEmail('');
    setErrors({});
    setFieldTouched({});
  };

  const formatCountdown = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const maskEmail = (email) => {
    if (!email || !email.includes('@')) return email;

    const [name, domain] = email.split('@');
    const maskedName = name.length > 2
      ? name.charAt(0) + '*'.repeat(name.length - 2) + name.charAt(name.length - 1)
      : '*'.repeat(name.length);
    return `${maskedName}@${domain}`;
  };

  // Render password requirements checklist
  const renderPasswordRequirements = () => {
    const currentPassword = mode === 'login' ? formData.password : forgotPasswordData.newPassword;

    if (!currentPassword) return null;

    const requirementsList = [
      {
        key: 'minLength',
        text: 'At least 8 characters long',
        met: passwordRequirements.minLength
      },
      {
        key: 'hasUpperCase',
        text: 'At least one uppercase letter (A-Z)',
        met: passwordRequirements.hasUpperCase
      },
      {
        key: 'hasLowerCase',
        text: 'At least one lowercase letter (a-z)',
        met: passwordRequirements.hasLowerCase
      },
      {
        key: 'hasNumber',
        text: 'At least one number (0-9)',
        met: passwordRequirements.hasNumber
      },
      {
        key: 'hasSpecialChar',
        text: 'At least one special character (!@#$%^&*)',
        met: passwordRequirements.hasSpecialChar
      },
      {
        key: 'noCommonPatterns',
        text: 'No common patterns (password, 123456, qwerty)',
        met: passwordRequirements.noCommonPatterns
      },
      {
        key: 'noRepeatingChars',
        text: 'No repeating characters (aaaa, 1111)',
        met: passwordRequirements.noRepeatingChars
      }
    ];

    return (
      <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200 animate-slide-up">
        <div className="flex items-center mb-2">
          <FaInfoCircle className="text-blue-600 mr-2" />
          <span className="text-sm font-medium text-gray-700">Password Requirements:</span>
        </div>
        <ul className="space-y-1 text-xs">
          {requirementsList.map((req) => (
            <li
              key={req.key}
              className={`flex items-center transition-all duration-200 ${req.met ? 'text-green-600' : 'text-gray-500'}`}
            >
              {req.met ? (
                <FaCheckCircle className="mr-2 text-green-600 flex-shrink-0" />
              ) : (
                <FaTimesCircle className="mr-2 text-gray-400 flex-shrink-0" />
              )}
              <span>{req.text}</span>
            </li>
          ))}
        </ul>

        {currentPassword && (
          <div className="mt-3 pt-2 border-t border-gray-200">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600">Password Strength:</span>
              <span className={`text-xs font-medium ${passwordStrength < 40 ? 'text-red-600' :
                passwordStrength < 70 ? 'text-yellow-600' :
                  passwordStrength < 90 ? 'text-blue-600' : 'text-green-600'
                }`}>
                {getPasswordStrengthText()}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${getPasswordStrengthColor()}`}
                style={{ width: `${passwordStrength}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Helper function to get country-specific example
  const getMobileExample = (countryCode) => {
    const examples = {
      '+91': '9876543210',
      '+1': '2125551234',
      '+44': '7123456789',
      '+61': '412345678',
      '+49': '15123456789',
      '+33': '612345678',
      '+81': '9012345678',
      '+86': '13800138000'
    };
    return examples[countryCode] || '9876543210';
  };

  // ─── Shared form content (used in both modes) ─────────────────────
  const formContent = (
    <div className="space-y-5">

      {/* Back button for non-login modes */}
      {mode !== 'login' && !forgotEmailSuccess && (
        <button
          onClick={() => {
            if (mode === 'forgot-password' || mode === 'forgot-email' || mode === 'depthead-login' || mode === 'depthead-signup') {
              setMode('login');
            } else if (mode === 'verify-otp') {
              setMode('forgot-password');
            } else if (mode === 'reset-password') {
              setMode('verify-otp');
            }
            resetForgotPasswordForm();
            resetForgotEmailForm();
          }}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-accent-600 font-medium transition-colors"
        >
          <FaArrowLeft className="text-xs" />
          Back to Login
        </button>
      )}

      {/* ── Success state: forgot email ── */}
      {forgotEmailSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl animate-slide-up">
          <div className="flex items-center gap-2 mb-2">
            <FaCheck className="text-emerald-600" />
            <h3 className="text-sm font-semibold text-emerald-800">Email Sent Successfully!</h3>
          </div>
          <p className="text-emerald-700 text-sm mb-3">
            Your registered email has been sent to: <strong>{maskEmail(recoveredEmail)}</strong>
          </p>
          <p className="text-emerald-600 text-xs mb-4">
            Please check your inbox (and spam folder).
          </p>
          <button
            onClick={() => { setMode('login'); resetForgotEmailForm(); }}
            className="btn-primary w-full py-2.5 text-sm"
          >
            Return to Login
          </button>
        </div>
      )}

      {!forgotEmailSuccess && (
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* ── Login / DeptHead forms ── */}
          {(mode === 'login' || mode === 'depthead-login' || mode === 'depthead-signup') && (
            <>
              {mode === 'depthead-signup' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                      <FaUserTie className="text-accent-500" />
                      Username *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        onBlur={() => handleBlur('username')}
                        className={`form-input pl-10 ${isFieldInvalid('username') ? 'border-red-400' : isFieldValid('username', formData.username) ? 'border-emerald-400' : ''}`}
                        placeholder="Enter username"
                        disabled={loading}
                      />
                      <FaUserTie className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                      {isFieldValid('username', formData.username) && <FaCheck className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 text-xs" />}
                      {isFieldInvalid('username') && <FaTimes className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 text-xs" />}
                    </div>
                    {errors.username && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.username}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                      <FaBuilding className="text-accent-500" />
                      Department *
                    </label>
                    <div className="relative">
                      <select
                        name="department"
                        value={formData.department}
                        onChange={handleChange}
                        onBlur={() => handleBlur('department')}
                        className={`form-input pl-10 ${isFieldInvalid('department') ? 'border-red-400' : isFieldValid('department', formData.department) ? 'border-emerald-400' : ''}`}
                        disabled={loading}
                      >
                        <option value="">Select Department</option>
                        {departments.map(d => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                      </select>
                      <FaBuilding className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                    </div>
                    {errors.department && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.department}</p>}
                  </div>
                </>
              )}

              {/* Email field */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                  <FaEnvelope className="text-accent-500" />
                  Email Address *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleEmailBlur}
                    onKeyDown={handleEmailKeyDown}
                    className={`form-input pl-10 pr-9 ${isFieldInvalid('email') ? 'border-red-400 focus:ring-red-400' : isFieldValid('email', formData.email) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                    placeholder="you@example.com"
                    disabled={loading}
                    maxLength={254}
                    autoComplete="email"
                  />
                  <FaUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                  {isFieldValid('email', formData.email) && <FaCheck className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 text-xs" />}
                  {isFieldInvalid('email') && <FaTimes className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 text-xs" />}
                </div>
                {errors.email && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.email}</p>}
                <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                  <FaInfoCircle className="flex-shrink-0" />
                  Allowed: letters, numbers, and: $ . _ - @ (one @ only)
                </p>
              </div>

              {/* Password field */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                  <FaLock className="text-accent-500" />
                  Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={() => handleBlur('password')}
                    onCopy={handlePasswordCopy}
                    onPaste={handlePasswordCopy}
                    onCut={handlePasswordCopy}
                    className={`form-input pl-10 pr-16 ${isFieldInvalid('password') ? 'border-red-400 focus:ring-red-400' : isFieldValid('password', formData.password) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                    placeholder="Your password"
                    disabled={loading}
                    maxLength={128}
                    autoComplete="current-password"
                  />
                  <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                  <div className="absolute right-10 top-1/2 -translate-y-1/2">
                    {isFieldValid('password', formData.password) && <FaCheck className="text-emerald-500 text-xs" />}
                    {isFieldInvalid('password') && <FaTimes className="text-red-500 text-xs" />}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    disabled={loading}
                  >
                    {showPassword ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                  </button>
                </div>
                {renderPasswordRequirements()}
                {errors.password && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.password}</p>}
              </div>

              {/* Forgot links */}
              {(mode === 'login' || mode === 'depthead-login') && (
                <div className="flex justify-between pt-0.5">
                  <button type="button" onClick={() => setMode('forgot-email')} className="text-xs font-semibold text-accent-600 hover:text-accent-700 transition-colors" disabled={loading}>
                    Forgot Email?
                  </button>
                  <button type="button" onClick={() => setMode('forgot-password')} className="text-xs font-semibold text-accent-600 hover:text-accent-700 transition-colors" disabled={loading}>
                    Forgot Password?
                  </button>
                </div>
              )}
            </>
          )}

          {/* ── Forgot Password form ── */}
          {mode === 'forgot-password' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                <FaEnvelope className="text-accent-500" />
                Registered Email *
              </label>
              <div className="relative">
                <input
                  type="email"
                  name="email"
                  value={forgotPasswordData.email}
                  onChange={handleChange}
                  onBlur={handleEmailBlur}
                  onKeyDown={handleEmailKeyDown}
                  className={`form-input pl-10 pr-9 ${isFieldInvalid('email') ? 'border-red-400 focus:ring-red-400' : isFieldValid('email', forgotPasswordData.email) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                  placeholder="Enter your registered email"
                  disabled={loading}
                  maxLength={254}
                />
                <FaEnvelope className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                {isFieldValid('email', forgotPasswordData.email) && <FaCheck className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 text-xs" />}
                {isFieldInvalid('email') && <FaTimes className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 text-xs" />}
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.email}</p>}
              <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                <FaInfoCircle className="flex-shrink-0" />
                Allowed: letters, numbers, and: $ . _ - @ (one @ only)
              </p>
              <p className="text-xs text-gray-500 mt-2">We'll send a 6-digit OTP to your email.</p>
            </div>
          )}

          {/* ── Forgot Email form ── */}
          {mode === 'forgot-email' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                <FaPhone className="text-accent-500" />
                Mobile Number *
              </label>
              <div className="flex gap-2">
                <select
                  value={forgotEmailData.countryCode}
                  onChange={(e) => setForgotEmailData(prev => ({ ...prev, countryCode: e.target.value }))}
                  className={`form-input w-28 flex-shrink-0 text-xs ${fieldTouched.countryCode ? 'border-accent-300' : ''}`}
                  disabled={loading}
                  onBlur={() => handleBlur('countryCode')}
                >
                  {countryCodes.map((country) => (
                    <option key={country.value} value={country.value}>{country.flag} {country.label}</option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <input
                    type="tel"
                    name="mobile"
                    value={forgotEmailData.mobile}
                    onChange={handleChange}
                    onBlur={handleMobileBlur}
                    onKeyDown={handleMobileKeyDown}
                    className={`form-input pl-10 pr-9 ${isFieldInvalid('mobile') ? 'border-red-400 focus:ring-red-400' : isFieldValid('mobile', forgotEmailData.mobile) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                    placeholder={`e.g. ${getMobileExample(forgotEmailData.countryCode)}`}
                    disabled={loading}
                    maxLength={15}
                    inputMode="tel"
                  />
                  <FaPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                  {isFieldValid('mobile', forgotEmailData.mobile) && <FaCheck className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 text-xs" />}
                  {isFieldInvalid('mobile') && <FaTimes className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 text-xs" />}
                </div>
              </div>
              {errors.mobile && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.mobile}</p>}
              <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1"><FaInfoCircle className="flex-shrink-0" />Enter without country code prefix.</p>
              <div className="mt-2 p-2.5 bg-accent-50 border border-accent-100 rounded-xl text-xs text-accent-700">
                <FaInfoCircle className="inline mr-1" />
                <strong>Format:</strong> {forgotEmailData.countryCode} {getMobileExample(forgotEmailData.countryCode)}
              </div>
            </div>
          )}

          {/* ── Verify OTP form ── */}
          {mode === 'verify-otp' && (
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-gray-600 flex items-center gap-1.5">
                  <FaEnvelope className="text-accent-500" />
                  6-Digit OTP *
                </label>
                {otpCountdown > 0 ? (
                  <span className="text-xs font-semibold text-red-500">Expires: {formatCountdown(otpCountdown)}</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={!canResendOtp || resendAttempts >= 3 || loading}
                    className={`text-xs flex items-center gap-1 font-semibold ${canResendOtp && resendAttempts < 3 ? 'text-accent-600 hover:text-accent-700' : 'text-gray-400 cursor-not-allowed'}`}
                  >
                    <FaSyncAlt className="text-[10px]" />
                    Resend OTP {resendAttempts > 0 && `(${3 - resendAttempts} left)`}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type="text"
                  name="otp"
                  value={forgotPasswordData.otp}
                  onChange={handleChange}
                  onBlur={() => handleBlur('otp')}
                  className={`form-input text-center text-2xl tracking-[0.5em] font-bold ${isFieldInvalid('otp') ? 'border-red-400 focus:ring-red-400' : isFieldValid('otp', forgotPasswordData.otp) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                  placeholder="000000"
                  disabled={loading}
                  maxLength={6}
                  inputMode="numeric"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {isFieldValid('otp', forgotPasswordData.otp) && <FaCheck className="text-emerald-500 text-xs" />}
                  {isFieldInvalid('otp') && <FaTimes className="text-red-500 text-xs" />}
                </div>
              </div>
              {errors.otp && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.otp}</p>}
              <p className="text-xs text-gray-500 mt-2">Code sent to {forgotPasswordData.email}</p>
              {otpCountdown === 0 && resendAttempts < 3 && (
                <p className="text-xs text-amber-600 mt-1">OTP expired. You can resend a new one.</p>
              )}
              {resendAttempts >= 3 && (
                <p className="text-xs text-red-600 mt-1">Maximum resend attempts reached.</p>
              )}
            </div>
          )}

          {/* ── Reset Password form ── */}
          {mode === 'reset-password' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                  <FaLock className="text-accent-500" />
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    name="newPassword"
                    value={forgotPasswordData.newPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('newPassword')}
                    className={`form-input pl-10 pr-16 ${isFieldInvalid('newPassword') ? 'border-red-400 focus:ring-red-400' : isFieldValid('newPassword', forgotPasswordData.newPassword) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                    placeholder="Enter new password"
                    disabled={loading}
                    maxLength={128}
                  />
                  <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                  <div className="absolute right-10 top-1/2 -translate-y-1/2">
                    {isFieldValid('newPassword', forgotPasswordData.newPassword) && <FaCheck className="text-emerald-500 text-xs" />}
                    {isFieldInvalid('newPassword') && <FaTimes className="text-red-500 text-xs" />}
                  </div>
                  <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" disabled={loading}>
                    {showNewPassword ? <FaEyeSlash className="text-sm" /> : <FaEye className="text-sm" />}
                  </button>
                </div>
                {renderPasswordRequirements()}
                {errors.newPassword && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.newPassword}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                  <FaLock className="text-accent-500" />
                  Confirm New Password *
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={forgotPasswordData.confirmPassword}
                    onChange={handleChange}
                    onBlur={() => handleBlur('confirmPassword')}
                    className={`form-input pl-10 pr-16 ${isFieldInvalid('confirmPassword') ? 'border-red-400 focus:ring-red-400' : isFieldValid('confirmPassword', forgotPasswordData.confirmPassword) ? 'border-emerald-400 focus:ring-emerald-400' : ''}`}
                    placeholder="Confirm new password"
                    disabled={loading}
                    maxLength={128}
                  />
                  <FaLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none" />
                  <div className="absolute right-10 top-1/2 -translate-y-1/2">
                    {isFieldValid('confirmPassword', forgotPasswordData.confirmPassword) && forgotPasswordData.newPassword === forgotPasswordData.confirmPassword && <FaCheck className="text-emerald-500 text-xs" />}
                    {isFieldInvalid('confirmPassword') && <FaTimes className="text-red-500 text-xs" />}
                  </div>
                </div>
                {errors.confirmPassword && <p className="mt-1 text-xs text-red-600 flex items-center gap-1"><FaTimes className="text-[10px]" />{errors.confirmPassword}</p>}
                {forgotPasswordData.newPassword && forgotPasswordData.confirmPassword && forgotPasswordData.newPassword === forgotPasswordData.confirmPassword && !errors.confirmPassword && (
                  <p className="mt-1 text-xs text-emerald-600 flex items-center gap-1"><FaCheck className="text-[10px]" />Passwords match</p>
                )}
              </div>
            </>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading ||
              ((mode === 'login' || mode === 'depthead-login') && (Object.keys(errors).length > 0 || !formData.email || !formData.password)) ||
              (mode === 'depthead-signup' && (Object.keys(errors).length > 0 || !formData.email || !formData.password || !formData.username || !formData.department)) ||
              (mode === 'forgot-password' && (errors.email || !forgotPasswordData.email)) ||
              (mode === 'forgot-email' && (errors.mobile || !forgotEmailData.mobile)) ||
              (mode === 'verify-otp' && (errors.otp || !forgotPasswordData.otp || (otpCountdown === 0 && resendAttempts >= 3))) ||
              (mode === 'reset-password' && (Object.keys(errors).length > 0 || !forgotPasswordData.newPassword || !forgotPasswordData.confirmPassword))
            }
            className="btn-primary w-full py-3 text-sm font-semibold mt-2"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2.5">
                <span className="spinner" />
                {(mode === 'login' || mode === 'depthead-login') && 'Signing In...'}
                {mode === 'depthead-signup' && 'Registering...'}
                {mode === 'forgot-password' && 'Sending OTP...'}
                {mode === 'forgot-email' && 'Retrieving Email...'}
                {mode === 'verify-otp' && 'Verifying OTP...'}
                {mode === 'reset-password' && 'Resetting Password...'}
              </span>
            ) : (
              <>
                {(mode === 'login' || mode === 'depthead-login') && 'Sign In'}
                {mode === 'depthead-signup' && 'Sign Up'}
                {mode === 'forgot-password' && 'Send OTP'}
                {mode === 'forgot-email' && 'Retrieve Email'}
                {mode === 'verify-otp' && 'Verify OTP'}
                {mode === 'reset-password' && 'Reset Password'}
              </>
            )}
          </button>
        </form>
      )}

      {/* ── Divider + register link ── */}
      {(mode === 'login' || mode === 'depthead-login') && !forgotEmailSuccess && (
        <>
          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-xs text-gray-400 font-medium">OR</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          <div>
            <p className="text-xs text-gray-500 text-center mb-3">
              {mode === 'login' ? "Don't have an account?" : 'Need to register?'}
            </p>
            {mode === 'login' ? (
              <Link to="/register" className="btn-secondary w-full flex items-center justify-center gap-2 py-2.5 text-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Create New Account
              </Link>
            ) : (
              <button type="button" onClick={() => setMode('depthead-signup')} className="btn-secondary w-full flex items-center justify-center gap-2 py-2.5 text-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Register as Department Head
              </button>
            )}
          </div>
        </>
      )}

      {/* Footer */}
      <div className="mt-5 pt-4 border-t border-gray-100 text-center">
        {(mode === 'login' || mode === 'depthead-login') && !forgotEmailSuccess && (
          <div className="mb-2">
            <button
              type="button"
              onClick={mode === 'login' ? handlePinLinkClick : () => setMode('login')}
              className="text-[11px] font-semibold text-pink-600 hover:text-pink-500 transition-colors"
            >
              {mode === 'login' ? 'Signup/Login for Departmental Heads' : 'Back to User Login'}
            </button>
          </div>
        )}
        <p className="text-[10px] text-gray-400">
          {(mode === 'login' || mode === 'depthead-login' || mode === 'depthead-signup') && 'By signing in, you agree to our Terms and Privacy Policy'}
          {mode === 'forgot-password' && 'OTP will expire in 5 minutes'}
          {mode === 'forgot-email' && "We'll send your registered email to you"}
          {mode === 'verify-otp' && 'Maximum 3 OTP verification attempts allowed'}
          {mode === 'reset-password' && 'Password must meet all security requirements'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">

      {/* ─── LEFT: Brand Panel ─────────────────────────────────────── */}
      <div
        className="hidden lg:flex lg:w-[42%] flex-col relative overflow-hidden"
        style={{ background: '#0D1B2A' }}
      >
        {/* Grid pattern */}
        <div className="absolute inset-0 login-grid-pattern opacity-100 pointer-events-none" />

        {/* Glow blobs */}
        <div
          className="absolute -top-40 -left-40 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)', filter: 'blur(40px)' }}
        />
        <div
          className="absolute -bottom-40 right-0 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)', filter: 'blur(40px)' }}
        />

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full p-10 xl:p-12">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-auto">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366f1, #3b82f6)' }}
            >
              <img
                src="/lavya.jpg"
                alt="BISAG-N"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<span style="color:white;font-weight:800;font-size:14px">B</span>';
                }}
              />
            </div>
            <span
              className="text-white font-semibold text-base tracking-tight"
              style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}
            >
              BISAG-N
            </span>
          </div>

          {/* Headline */}
          <div className="py-10">
            <h1
              className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.08] mb-5"
              style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}
            >
              Workforce<br />
              <span
                className="text-transparent bg-clip-text"
                style={{ backgroundImage: 'linear-gradient(135deg, #818cf8, #60a5fa)' }}
              >
                Intelligence
              </span>
              <br />
              Platform
            </h1>
            <p className="text-slate-400 text-base leading-relaxed max-w-xs">
              AI-powered skill gap analysis, fitness matching, and merit allocation for modern HR governance.
            </p>
          </div>

          {/* Feature chips */}
          <div className="flex flex-wrap gap-2 mb-8">
            {['AI-Powered Analysis', 'Skill Gap Detection', 'Merit Allocation', 'Fitness Matching', 'Interview Management'].map(f => (
              <span
                key={f}
                className="px-3 py-1.5 rounded-full text-xs font-medium text-slate-400"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                {f}
              </span>
            ))}
          </div>

          <p className="text-slate-700 text-xs">By Lavya Workshop · BISAG-N</p>
        </div>
      </div>

      {/* ─── RIGHT: Form Panel ──────────────────────────────────────── */}
      <div className="flex-1 flex flex-col bg-white overflow-y-auto">
        <div className="flex-1 flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-[400px]">

            {/* Mobile-only logo header */}
            <div className="lg:hidden text-center mb-8">
              <div
                className="w-12 h-12 rounded-2xl mx-auto mb-3 overflow-hidden flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6366f1, #3b82f6)' }}
              >
                <img
                  src="/lavya.jpg"
                  alt="BISAG-N"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<span style="color:white;font-weight:800;font-size:16px">B</span>';
                  }}
                />
              </div>
              <h2 className="font-bold text-gray-900 text-lg" style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}>BISAG-N</h2>
              <p className="text-gray-500 text-xs">Workforce Intelligence Platform</p>
            </div>

            {/* Form card header */}
            <div className="mb-6">
              <h2
                className="text-2xl font-bold text-gray-900 leading-tight"
                style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}
              >
                {mode === 'login' && 'Welcome back'}
                {mode === 'depthead-login' && 'Dept Head Access'}
                {mode === 'depthead-signup' && 'Register as Dept Head'}
                {mode === 'forgot-password' && 'Reset your password'}
                {mode === 'verify-otp' && 'Verify your email'}
                {mode === 'reset-password' && 'Set new password'}
                {mode === 'forgot-email' && 'Recover your email'}
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                {mode === 'login' && 'Sign in to your BISAG-N account'}
                {mode === 'depthead-login' && 'Sign in as Department Head'}
                {mode === 'depthead-signup' && 'Create your department head account'}
                {mode === 'forgot-password' && 'Enter your email to receive a reset OTP'}
                {mode === 'verify-otp' && 'Enter the 6-digit OTP sent to your email'}
                {mode === 'reset-password' && 'Choose a strong new password'}
                {mode === 'forgot-email' && 'Enter your mobile to retrieve registered email'}
              </p>
            </div>

            {/* Form content */}
            {formContent}
          </div>
        </div>
      </div>

      {/* ─── Security Pin Modal ─────────────────────────────────────── */}
      {showPinModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 animate-scale-in">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-pink-50 flex items-center justify-center mx-auto mb-4">
                <FaLock className="text-pink-600 text-xl" />
              </div>
              <h3 className="text-lg font-bold text-gray-900" style={{ fontFamily: 'Bricolage Grotesque, DM Sans, sans-serif' }}>
                Security Verification
              </h3>
              <p className="text-gray-500 text-sm mt-1">Enter 6-digit pin to access Departmental flow</p>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-5">
              <div className="relative">
                <input
                  type="password"
                  value={pinValue}
                  onChange={(e) => setPinValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="form-input text-center text-3xl tracking-[1em] font-bold py-4 border-2 border-pink-100 focus:border-pink-500 focus:ring-pink-500/20"
                  placeholder="••••••"
                  autoFocus
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-[2] px-4 py-3 rounded-xl text-white text-sm font-bold transition-colors"
                  style={{ background: '#be185d' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#9d174d'}
                  onMouseLeave={e => e.currentTarget.style.background = '#be185d'}
                >
                  Verify Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;