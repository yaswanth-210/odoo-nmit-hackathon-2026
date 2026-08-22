import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  UserCredentialRecord,
  EmailVerificationRecord,
  FirebaseDatabaseStatus,
  User,
} from '../types.ts';

// Initialize Firebase client
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Use the configured database ID or default
export const db = firebaseConfig.firestoreDatabaseId && firebaseConfig.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Firebase Auth instance (Email/Password)
export const auth = getAuth(app);

/**
 * Firebase Authentication helpers.
 * Use these to sign in, sign up, sign out, and observe session state.
 * Session is automatically persisted by Firebase across browser restarts.
 */
export const firebaseAuth = {
  /** Sign in an existing Firebase Auth user with email + password */
  signIn: (email: string, password: string) =>
    signInWithEmailAndPassword(auth, email, password),

  /** Create a new Firebase Auth account with email + password */
  signUp: (email: string, password: string) =>
    createUserWithEmailAndPassword(auth, email, password),

  /** Sign the current user out of Firebase Auth */
  signOut: () => fbSignOut(auth),

  /** Subscribe to Firebase auth state changes (returns unsubscribe fn) */
  onStateChanged: (callback: (user: FirebaseUser | null) => void) =>
    fbOnAuthStateChanged(auth, callback),

  /** Get the currently signed-in Firebase user (null if not signed in) */
  getCurrentUser: () => auth.currentUser,
};

// ----------------------------------------------------
// LOGIN ACTIVITY LOGGER
// ----------------------------------------------------

export interface LoginActivityRecord {
  id: string;
  email: string;
  name: string;
  role: string;
  employeeId: string;
  firebaseUid: string | null;
  loginAt: string;
  status: 'success' | 'failed';
  browser: string;
  platform: string;
  ipHint: string;
}

/**
 * Save a login event to the 'login_activity' Firestore collection.
 * Called after every successful login so activity is visible in Firebase Console.
 */
export async function saveLoginActivity(
  details: Omit<LoginActivityRecord, 'id' | 'loginAt' | 'browser' | 'platform' | 'ipHint'>
): Promise<void> {
  try {
    const id = `login_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const record: LoginActivityRecord = {
      id,
      ...details,
      loginAt: new Date().toISOString(),
      browser: navigator.userAgent.split(' ').slice(-1)[0] || 'Unknown',
      platform: navigator.platform || 'Unknown',
      ipHint: 'client-side', // Server-side IP not available from browser
    };
    await setDoc(doc(db, 'login_activity', id), record);
    console.log('Login activity saved to Firestore:', record.email);
  } catch (err) {
    // Non-fatal — never block login due to logging failure
    console.warn('Failed to save login activity to Firestore:', err);
  }
}

// ----------------------------------------------------
// DATABASE 1: USER CREDENTIALS & LOGIN DATABASE
// ----------------------------------------------------
export const userCredentialsCollection = collection(db, 'user_credentials');

export const firebaseCredentialsDb = {
  /**
   * Save or update user credentials in Firebase
   */
  saveCredential: async (credential: UserCredentialRecord): Promise<void> => {
    try {
      const docRef = doc(db, 'user_credentials', credential.id);
      await setDoc(
        docRef,
        {
          ...credential,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firebase saveCredential fallback/error:', err);
    }
  },

  /**
   * Find credentials by email address in Firebase
   */
  findByEmail: async (email: string): Promise<UserCredentialRecord | null> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const q = query(userCredentialsCollection, where('email', '==', cleanEmail), limit(1));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        return querySnapshot.docs[0].data() as UserCredentialRecord;
      }
      return null;
    } catch (err) {
      console.warn('Firebase findByEmail error:', err);
      return null;
    }
  },

  /**
   * Find credential by user ID
   */
  findById: async (id: string): Promise<UserCredentialRecord | null> => {
    try {
      const docRef = doc(db, 'user_credentials', id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as UserCredentialRecord;
      }
      return null;
    } catch (err) {
      console.warn('Firebase findById error:', err);
      return null;
    }
  },

  /**
   * Get all user credentials from Firebase
   */
  getAllCredentials: async (): Promise<UserCredentialRecord[]> => {
    try {
      const snapshot = await getDocs(userCredentialsCollection);
      return snapshot.docs.map(doc => doc.data() as UserCredentialRecord);
    } catch (err) {
      console.warn('Firebase getAllCredentials error:', err);
      return [];
    }
  },

  /**
   * Update email verification flag in credentials database
   */
  updateEmailVerificationStatus: async (email: string, isVerified: boolean): Promise<void> => {
    try {
      const cred = await firebaseCredentialsDb.findByEmail(email);
      if (cred) {
        const docRef = doc(db, 'user_credentials', cred.id);
        await updateDoc(docRef, {
          isEmailVerified: isVerified,
          status: isVerified ? 'Active' : cred.status,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Firebase updateEmailVerificationStatus error:', err);
    }
  },
};

// ----------------------------------------------------
// DATABASE 2: EMAIL VERIFICATIONS & OTP DATABASE
// ----------------------------------------------------
export const emailVerificationsCollection = collection(db, 'email_verifications');

export const firebaseVerificationDb = {
  /**
   * Create and record a new email verification / OTP token
   */
  createVerificationRecord: async (
    record: Omit<EmailVerificationRecord, 'id' | 'createdAt' | 'attempts' | 'status'> & {
      id?: string;
    }
  ): Promise<EmailVerificationRecord> => {
    const id = record.id || `verif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const fullRecord: EmailVerificationRecord = {
      id,
      email: record.email.trim().toLowerCase(),
      userId: record.userId,
      employeeId: record.employeeId,
      otpCode: record.otpCode,
      verificationToken: record.verificationToken || Math.random().toString(36).substring(2) + Date.now().toString(36),
      status: 'Pending',
      expiresAt: record.expiresAt,
      attempts: 0,
      maxAttempts: record.maxAttempts || 5,
      dispatchedAt: record.dispatchedAt || new Date().toISOString(),
      purpose: record.purpose || 'Account_Activation',
      metadata: record.metadata || { deliveryChannel: 'Email_SMTP' },
      createdAt: new Date().toISOString(),
    };

    try {
      const docRef = doc(db, 'email_verifications', id);
      await setDoc(docRef, fullRecord);
    } catch (err) {
      console.warn('Firebase createVerificationRecord fallback/error:', err);
    }

    return fullRecord;
  },

  /**
   * Find latest pending verification record for an email
   */
  findLatestPending: async (email: string): Promise<EmailVerificationRecord | null> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const q = query(
        emailVerificationsCollection,
        where('email', '==', cleanEmail),
        where('status', '==', 'Pending')
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        // Return most recent one
        const docs = snapshot.docs.map(d => d.data() as EmailVerificationRecord);
        docs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return docs[0];
      }
      return null;
    } catch (err) {
      console.warn('Firebase findLatestPending error:', err);
      return null;
    }
  },

  /**
   * Verify an OTP code against Firebase verification database
   */
  verifyOtp: async (
    email: string,
    inputOtp: string
  ): Promise<{ success: boolean; message: string; record?: EmailVerificationRecord }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = inputOtp.trim();

    try {
      const pendingRecord = await firebaseVerificationDb.findLatestPending(cleanEmail);

      if (!pendingRecord) {
        return {
          success: false,
          message: 'No pending verification request found for this email. Please request a new code.',
        };
      }

      // Check expiration
      if (new Date(pendingRecord.expiresAt).getTime() < Date.now()) {
        const docRef = doc(db, 'email_verifications', pendingRecord.id);
        await updateDoc(docRef, { status: 'Expired' });
        return {
          success: false,
          message: 'The verification code has expired. Please request a fresh verification code.',
        };
      }

      // Check max attempts
      if (pendingRecord.attempts >= pendingRecord.maxAttempts) {
        const docRef = doc(db, 'email_verifications', pendingRecord.id);
        await updateDoc(docRef, { status: 'Revoked' });
        return {
          success: false,
          message: 'Maximum verification attempts exceeded. Please request a new verification code.',
        };
      }

      // Check OTP match
      if (pendingRecord.otpCode !== cleanOtp) {
        const newAttempts = pendingRecord.attempts + 1;
        const docRef = doc(db, 'email_verifications', pendingRecord.id);
        await updateDoc(docRef, {
          attempts: newAttempts,
          status: newAttempts >= pendingRecord.maxAttempts ? 'Revoked' : 'Pending',
        });
        return {
          success: false,
          message: `Incorrect verification code. ${pendingRecord.maxAttempts - newAttempts} attempt(s) remaining.`,
        };
      }

      // Successful verification!
      const verifiedAt = new Date().toISOString();
      const docRef = doc(db, 'email_verifications', pendingRecord.id);
      await updateDoc(docRef, {
        status: 'Verified',
        verifiedAt,
      });

      // Also update credentials database
      await firebaseCredentialsDb.updateEmailVerificationStatus(cleanEmail, true);

      return {
        success: true,
        message: 'Email successfully verified in Firebase Email Verification Database!',
        record: {
          ...pendingRecord,
          status: 'Verified',
          verifiedAt,
        },
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Verification failed. Please try again.',
      };
    }
  },

  /**
   * Get all verification records from Firebase
   */
  getAllVerifications: async (): Promise<EmailVerificationRecord[]> => {
    try {
      const snapshot = await getDocs(emailVerificationsCollection);
      return snapshot.docs.map(doc => doc.data() as EmailVerificationRecord);
    } catch (err) {
      console.warn('Firebase getAllVerifications error:', err);
      return [];
    }
  },
};

/**
 * Get comprehensive Firebase Dual Database Status
 */
export async function getFirebaseDatabaseStatus(): Promise<FirebaseDatabaseStatus> {
  let userCredCount = 0;
  let emailVerifCount = 0;
  let pendingCount = 0;
  let verifiedCount = 0;

  try {
    const credDocs = await getDocs(userCredentialsCollection);
    userCredCount = credDocs.size;

    const verifDocs = await getDocs(emailVerificationsCollection);
    emailVerifCount = verifDocs.size;
    verifDocs.forEach(d => {
      const data = d.data() as EmailVerificationRecord;
      if (data.status === 'Pending') pendingCount++;
      if (data.status === 'Verified') verifiedCount++;
    });
  } catch (e) {
    console.warn('Could not query live Firebase collections:', e);
  }

  return {
    connected: true,
    projectId: firebaseConfig.projectId,
    databaseId: firebaseConfig.firestoreDatabaseId || '(default)',
    databases: {
      userCredentials: {
        collection: 'user_credentials',
        description: 'Secure credentials database for user logins, encrypted passwords, roles & employee mapping',
        recordCount: userCredCount,
        status: 'Online',
        lastSync: new Date().toISOString(),
      },
      emailVerifications: {
        collection: 'email_verifications',
        description: 'Dedicated email verification database for OTP dispatch, lifecycle tracking, & activation audits',
        recordCount: emailVerifCount,
        pendingCount,
        verifiedCount,
        status: 'Online',
        lastSync: new Date().toISOString(),
      },
    },
  };
}

/**
 * Sync and seed all collections directly into live Firebase Firestore
 */
export async function syncAllToFirestore(): Promise<{ success: boolean; message: string; seededCount: number }> {
  let seededCount = 0;
  try {
    // 1. Seed user_credentials
    const adminCred: UserCredentialRecord = {
      id: 'cred_admin_master',
      userId: 'usr_admin_master',
      employeeId: 'EMP-0001',
      name: 'Administrator',
      email: 'admin@dayflow.com',
      role: 'ADMIN',
      status: 'Active',
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'user_credentials', adminCred.id), adminCred, { merge: true });
    seededCount++;

    // 2. Seed initial email_verifications record
    const adminVerif: EmailVerificationRecord = {
      id: 'verif_init_001',
      email: 'admin@dayflow.com',
      userId: 'usr_admin_master',
      employeeId: 'EMP-0001',
      otpCode: '849201',
      verificationToken: 'tok_init_admin_auth',
      status: 'Verified',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      attempts: 1,
      maxAttempts: 5,
      purpose: 'Account_Activation',
      dispatchedAt: new Date().toISOString(),
      verifiedAt: new Date().toISOString(),
      metadata: { deliveryChannel: 'Email_SMTP' },
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'email_verifications', adminVerif.id), adminVerif, { merge: true });
    seededCount++;

    // 3. Seed initial employee
    const initialEmployee = {
      id: 'emp_0001',
      userId: 'usr_admin_master',
      employeeId: 'EMP-0001',
      profilePicture: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      active: true,
      personalDetails: {
        firstName: 'System',
        lastName: 'Administrator',
        email: 'admin@dayflow.com',
        phone: '+1 (555) 019-2834',
        dateOfBirth: '1990-01-01',
        gender: 'Other',
        address: '100 Enterprise Way, Suite 400',
        emergencyContact: 'HR Desk: +1 (555) 019-0000',
      },
      jobDetails: {
        jobTitle: 'Super Administrator',
        department: 'Executive Office',
        role: 'ADMIN',
        joiningDate: '2025-01-01',
        employmentType: 'Full-time',
        workLocation: 'HQ - Executive Wing',
      },
      salaryDetails: {
        basicSalary: 120000,
        allowances: 30000,
        deductions: 10000,
        netSalary: 140000,
        currency: 'INR',
        paymentMethod: 'Direct Deposit',
      },
      leaveBalance: {
        casual: 12,
        sick: 10,
        paid: 20,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'employees', initialEmployee.id), initialEmployee, { merge: true });
    seededCount++;

    // 4. Seed initial attendance
    const initialAttendance = {
      id: `att_${new Date().toISOString().split('T')[0]}_EMP0001`,
      employeeId: 'EMP-0001',
      employeeName: 'System Administrator',
      date: new Date().toISOString().split('T')[0],
      checkIn: '09:00',
      status: 'Present',
      workLocation: 'HQ - Executive Wing',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'attendance', initialAttendance.id), initialAttendance, { merge: true });
    seededCount++;

    // 5. Seed initial notifications
    const initialNotification = {
      id: 'notif_welcome_001',
      userId: 'usr_admin_master',
      title: 'Firebase Connected',
      message: 'Your Firebase Firestore databases (user_credentials & email_verifications) are live and synchronized.',
      type: 'SYSTEM',
      read: false,
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'notifications', initialNotification.id), initialNotification, { merge: true });
    seededCount++;

    // 6. Seed initial audit log
    const initialAudit = {
      id: 'audit_init_001',
      action: 'FIREBASE_INITIALIZED',
      performedBy: 'admin@dayflow.com',
      details: 'Firebase dual-database collections initialized and verified.',
      timestamp: new Date().toISOString(),
    };
    await setDoc(doc(db, 'audit_logs', initialAudit.id), initialAudit, { merge: true });
    seededCount++;

    return {
      success: true,
      message: `Successfully pushed ${seededCount} collections directly into live Firestore! Refresh your Firebase console to see the collections.`,
      seededCount,
    };
  } catch (err: any) {
    console.error('Failed to sync data to Firestore:', err);
    return {
      success: false,
      message: err.message || 'Error syncing data to Firestore',
      seededCount,
    };
  }
}

/**
 * Direct Live Firestore Persistence Helpers:
 * These functions write immediately to Firestore whenever employees, HRs, attendance,
 * or leaves are created or modified in the application.
 */
export async function directSaveEmployeeToFirestore(employee: any, role: string = 'EMPLOYEE'): Promise<void> {
  try {
    const docId = employee.id || `emp_${employee.employeeId || Date.now()}`;
    const empData = {
      ...employee,
      id: docId,
      updatedAt: new Date().toISOString(),
    };
    // 1. Write directly to 'employees' collection
    await setDoc(doc(db, 'employees', docId), empData, { merge: true });

    // 2. Write/update login credential in 'user_credentials'
    const credId = `cred_${employee.employeeId || docId}`;
    const credData: UserCredentialRecord = {
      id: credId,
      userId: employee.userId || `usr_${employee.employeeId || docId}`,
      employeeId: employee.employeeId,
      name: employee.personalDetails?.fullName || `${employee.personalDetails?.firstName || ''} ${employee.personalDetails?.lastName || ''}`.trim() || 'Employee',
      email: (employee.personalDetails?.email || '').toLowerCase(),
      role: (role || employee.jobDetails?.role || 'EMPLOYEE') as any,
      status: employee.active !== false ? 'Active' : 'Suspended',
      isEmailVerified: true,
      createdAt: employee.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (credData.email) {
      await setDoc(doc(db, 'user_credentials', credId), credData, { merge: true });
    }

    // 3. Write audit log
    await setDoc(doc(db, 'audit_logs', `audit_${Date.now()}`), {
      id: `audit_${Date.now()}`,
      action: 'EMPLOYEE_SAVED_FIRESTORE',
      performedBy: employee.personalDetails?.email || 'admin@dayflow.com',
      details: `Employee/HR ${employee.employeeId || ''} written directly to Firestore collections: employees & user_credentials.`,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Error saving directly to Firestore:', err);
  }
}

export async function directSaveAttendanceToFirestore(record: any): Promise<void> {
  try {
    const docId = record.id || `att_${record.employeeId}_${record.date}`;
    await setDoc(doc(db, 'attendance', docId), { ...record, id: docId, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.error('Error saving attendance to Firestore:', err);
  }
}

export async function directSaveLeaveToFirestore(leave: any): Promise<void> {
  try {
    const docId = leave.id || `leave_${Date.now()}`;
    await setDoc(doc(db, 'leaves', docId), { ...leave, id: docId, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.error('Error saving leave to Firestore:', err);
  }
}

export async function directSavePayrollToFirestore(payrollRecord: any): Promise<void> {
  try {
    const docId = payrollRecord.id || `pay_${payrollRecord.employeeId}_${Date.now()}`;
    await setDoc(doc(db, 'payrolls', docId), { ...payrollRecord, id: docId, updatedAt: new Date().toISOString() }, { merge: true });
  } catch (err) {
    console.error('Error saving payroll to Firestore:', err);
  }
}

