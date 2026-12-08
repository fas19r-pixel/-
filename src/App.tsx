import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  BarChart3,
  Coffee,
  DatabaseBackup,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  ActiveTab,
  TransactionInput,
  TransactionRecord,
  TransactionType,
  UserProfileRecord,
} from './types';
import {
  createTransaction,
  deleteTransaction,
  ensureUserProfile,
  updateTransaction,
} from './services/ledgerService';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { BackupSettingsView } from './components/BackupSettingsView';
import { TransactionModal } from './components/TransactionModal';
import {
  TransactionEffectOverlay,
  TransactionEffectState,
} from './components/TransactionEffectOverlay';

const TAB_TITLES: Record<ActiveTab, string> = {
  dashboard: 'ภาพรวมบัญชี',
  history: 'ประวัติรายการ',
  reports: 'รายงานสรุป',
  backup: 'สำรองข้อมูลและงบประมาณ',
};

const CAFE_HERO_IMAGE = '/src/assets/images/cafe_ledger_hero_1796701914267.jpg';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [txEffect, setTxEffect] = useState<TransactionEffectState | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        setTransactions([]);
        setDataLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid || !user) return;
    let active = true;
    setDataLoading(true);

    ensureUserProfile(uid, user.displayName || user.email || 'ผู้ใช้งาน')
      .then((prof) => {
        if (active) setProfile(prof);
      })
      .catch((err) => {
        if (active) setAsyncError(err instanceof Error ? err : new Error(String(err)));
      });

    const txQuery = query(
      collection(db, 'transactions'),
      where('userId', '==', uid),
      limit(500)
    );

    const unsubscribe = onSnapshot(
      txQuery,
      (snapshot) => {
        const items: TransactionRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || ''),
            type: data.type === 'income' ? 'income' : 'expense',
            amount: Number(data.amount) || 0,
            category: String(data.category || ''),
            note: String(data.note || ''),
            occurredAt: String(data.occurredAt || ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });

        items.sort((a, b) => {
          const cmp = b.occurredAt.localeCompare(a.occurredAt);
          return cmp !== 0 ? cmp : b.id.localeCompare(a.id);
        });

        setTransactions(items);
        setDataLoading(false);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'transactions');
        } catch (wrapped) {
          setAsyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authReady, uid, user]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'คุณได้ปิดหน้าต่างเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง'
          : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const openCreateModal = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setModalInitialType(type);
    setModalOpen(true);
  };

  const openEditModal = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setModalInitialType(tx.type);
    setModalOpen(true);
  };

  const handleModalSubmit = async (input: TransactionInput, editingId?: string) => {
    if (editingId) {
      await updateTransaction(editingId, input);
    } else {
      await createTransaction(input);
      setTxEffect({
        id: Date.now(),
        type: input.type,
        amount: input.amount,
        category: input.category,
      });
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    await deleteTransaction(id);
  };

  const navItems = useMemo(
    () => [
      { id: 'dashboard' as const, label: 'ภาพรวม', icon: LayoutDashboard },
      { id: 'history' as const, label: 'ประวัติรายการ', icon: ListOrdered },
      { id: 'reports' as const, label: 'รายงานสรุป', icon: BarChart3 },
      { id: 'backup' as const, label: 'สำรองข้อมูล', icon: DatabaseBackup },
    ],
    []
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#786354]">
          <Coffee className="w-4 h-4 text-[#B86B35]" />
          <span>กำลังเตรียมสมุดบัญชีของคุณ...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
          {/* Editorial Café Visual Column */}
          <div className="lg:col-span-6 relative min-h-[220px] lg:min-h-[460px] bg-[#EFE8DD]">
            {!heroImgFailed ? (
              <img
                src={CAFE_HERO_IMAGE}
                alt="โต๊ะไม้ในร้านกาแฟสไตล์มินิมอลพร้อมสมุดบันทึกและลาเต้อาร์ต"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#EFE8DD] via-[#E5D8C5] to-[#D6C3A8] flex flex-col items-center justify-center p-8 text-[#4A3222] gap-3">
                <Coffee className="w-10 h-10 text-[#8C4D20]" />
                <span className="text-sm font-medium">สมุดบัญชีประจำวัน</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#2C1E16]/75 via-[#2C1E16]/15 to-transparent flex items-end p-6">
              <div className="text-[#FAF7F2] space-y-1">
                <p className="text-sm font-medium text-[#EFE3D2]">
                  จดบันทึกการเงินทุกวันในบรรยากาศสบายตา
                </p>
                <p className="text-xs text-[#D8CBB8]">
                  เรียบง่าย อบอุ่น และตรวจสอบยอดเงินเข้า-ออกได้ทุกที่
                </p>
              </div>
            </div>
          </div>

          {/* Sign-In Form Column */}
          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#2C1E16] text-[#FAF7F2] flex items-center justify-center shrink-0">
                  <Coffee className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-[#2C1E16]">สมุดบัญชีประจำวัน</h1>
                  <p className="text-xs text-[#786354]">บัญชีรายรับ-รายจ่ายส่วนบุคคล</p>
                </div>
              </div>

              <div className="space-y-3 border-t border-b border-[#EFE8DD] py-5">
                <p className="text-sm text-[#574539] leading-relaxed">
                  บันทึกรายรับ-รายจ่ายได้รวดเร็วในไม่กี่วินาที คำนวณยอดคงเหลืออัตโนมัติ พร้อมกราฟสรุปและส่งออกรายงาน Excel / PDF
                </p>
                <div className="flex items-center gap-2 text-xs text-[#247A4B]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>ข้อมูลจัดเก็บถาวรและเป็นส่วนตัวเฉพาะบัญชีของคุณ</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {authError && (
                <div className="p-3 rounded-lg bg-[#FDF2F0] border border-[#F5C6C0] text-xs text-[#B93829]">
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#2C1E16] hover:bg-[#3E2B20] rounded-xl transition-colors disabled:opacity-50"
              >
                <span>{signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFDF9] border-r border-[#EAE2D6]">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#F1EAE0]">
          <div className="w-8 h-8 rounded-lg bg-[#2C1E16] text-[#FAF7F2] flex items-center justify-center shrink-0">
            <Coffee className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-[#2C1E16] whitespace-nowrap">
            สมุดบัญชีประจำวัน
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#F4ECE1] text-[#8C4D20]'
                    : 'text-[#6F5A4B] hover:text-[#2C1E16] hover:bg-[#FAF6F0]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#B86B35]' : 'text-[#9A8677]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F1EAE0] space-y-3">
          <div className="px-2">
            <p className="text-sm font-medium text-[#2C1E16] truncate">
              {user.displayName || 'ผู้ใช้งาน'}
            </p>
            <p className="text-xs text-[#8D7868] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#6F5A4B] hover:text-[#B93829] hover:bg-[#FDF2F0] rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-10">
        {/* Top Bar (Desktop & Non-sticky Mobile) */}
        <header className="bg-[#FFFDF9] border-b border-[#EAE2D6] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-[#2C1E16] text-[#FAF7F2] flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4" />
            </div>
            <h1 className="text-base sm:text-lg font-bold text-[#2C1E16] truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openCreateModal('expense')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#FAF7F2] bg-[#2C1E16] hover:bg-[#3E2B20] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรายการ</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="ออกจากระบบ"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-[#786354] hover:text-[#B93829] hover:bg-[#FDF2F0] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              transactions={transactions}
              monthlyBudget={profile?.monthlyBudget ?? 0}
              loading={dataLoading}
              onOpenModal={openCreateModal}
              onEditTransaction={openEditModal}
              onNavigateHistory={() => setActiveTab('history')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              transactions={transactions}
              onOpenModal={openCreateModal}
              onEditTransaction={openEditModal}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === 'reports' && <ReportsView transactions={transactions} />}

          {activeTab === 'backup' && (
            <BackupSettingsView
              uid={user.uid}
              profile={profile}
              transactions={transactions}
              onBudgetUpdated={(nextBudget) =>
                setProfile((prev) => (prev ? { ...prev, monthlyBudget: nextBudget } : prev))
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Compact 60px height) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] bg-[#FFFDF9] border-t border-[#EAE2D6] grid grid-cols-5 items-center px-1">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
            activeTab === 'dashboard' ? 'text-[#B86B35]' : 'text-[#8D7868]'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>ภาพรวม</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
            activeTab === 'history' ? 'text-[#B86B35]' : 'text-[#8D7868]'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>ประวัติ</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => openCreateModal('expense')}
            aria-label="เพิ่มรายการใหม่"
            className="w-11 h-11 rounded-full bg-[#B86B35] hover:bg-[#9E5929] text-white flex items-center justify-center shadow-sm transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
            activeTab === 'reports' ? 'text-[#B86B35]' : 'text-[#8D7868]'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>รายงาน</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('backup')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
            activeTab === 'backup' ? 'text-[#B86B35]' : 'text-[#8D7868]'
          }`}
        >
          <DatabaseBackup className="w-4 h-4" />
          <span>สำรอง</span>
        </button>
      </nav>

      {/* Create / Edit Transaction Modal */}
      <TransactionModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        editingTransaction={editingTx}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSubmit={handleModalSubmit}
      />

      {/* Income Celebration / Expense Sympathy Effect */}
      <TransactionEffectOverlay
        effect={txEffect}
        onDismiss={() => setTxEffect(null)}
      />
    </div>
  );
}
