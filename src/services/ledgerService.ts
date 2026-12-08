import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { TransactionInput, UserProfileRecord, VALIDATION_LIMITS } from '../types';
import { sanitizeAndValidateTransaction } from '../utils/format';

export async function ensureUserProfile(
  uid: string,
  displayName: string
): Promise<UserProfileRecord> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || uid),
        displayName: String(data.displayName || displayName || 'ผู้ใช้งาน'),
        monthlyBudget: typeof data.monthlyBudget === 'number' ? data.monthlyBudget : 0,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    }

    const safeName =
      (displayName || 'ผู้ใช้งาน').trim().slice(0, VALIDATION_LIMITS.MAX_DISPLAY_NAME_LENGTH) ||
      'ผู้ใช้งาน';

    await setDoc(docRef, {
      uid,
      displayName: safeName,
      monthlyBudget: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid,
      displayName: safeName,
      monthlyBudget: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserBudget(uid: string, monthlyBudget: number): Promise<void> {
  const path = `users/${uid}`;
  const safeBudget = Number.isFinite(monthlyBudget)
    ? Math.max(0, Math.min(VALIDATION_LIMITS.MAX_AMOUNT, Math.round(monthlyBudget * 100) / 100))
    : 0;
  try {
    await updateDoc(doc(db, 'users', uid), {
      monthlyBudget: safeBudget,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTransaction(input: TransactionInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนบันทึกรายการ');
  }
  const check = sanitizeAndValidateTransaction(input);
  if (!check.valid || !check.sanitized) {
    throw new Error(check.error || 'ข้อมูลไม่ถูกต้อง');
  }

  const colPath = 'transactions';
  try {
    const docRef = await addDoc(collection(db, colPath), {
      userId: uid,
      type: check.sanitized.type,
      amount: check.sanitized.amount,
      category: check.sanitized.category,
      note: check.sanitized.note,
      occurredAt: check.sanitized.occurredAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function updateTransaction(
  transactionId: string,
  input: TransactionInput
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนแก้ไขรายการ');
  }
  const check = sanitizeAndValidateTransaction(input);
  if (!check.valid || !check.sanitized) {
    throw new Error(check.error || 'ข้อมูลไม่ถูกต้อง');
  }

  const path = `transactions/${transactionId}`;
  try {
    await updateDoc(doc(db, 'transactions', transactionId), {
      type: check.sanitized.type,
      amount: check.sanitized.amount,
      category: check.sanitized.category,
      note: check.sanitized.note,
      occurredAt: check.sanitized.occurredAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(transactionId: string): Promise<void> {
  const path = `transactions/${transactionId}`;
  try {
    await deleteDoc(doc(db, 'transactions', transactionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchImportTransactions(
  items: TransactionInput[]
): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนนำเข้าข้อมูล');
  }

  const validItems: TransactionInput[] = [];
  for (const item of items) {
    const res = sanitizeAndValidateTransaction(item);
    if (res.valid && res.sanitized) {
      validItems.push(res.sanitized);
    }
  }

  if (validItems.length === 0) {
    return 0;
  }

  const colPath = 'transactions';
  const CHUNK_SIZE = 400;
  let importedCount = 0;

  try {
    for (let i = 0; i < validItems.length; i += CHUNK_SIZE) {
      const chunk = validItems.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const item of chunk) {
        const ref = doc(collection(db, colPath));
        batch.set(ref, {
          userId: uid,
          type: item.type,
          amount: item.amount,
          category: item.category,
          note: item.note,
          occurredAt: item.occurredAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      importedCount += chunk.length;
    }
    return importedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}
