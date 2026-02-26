import React, { useState, useEffect } from 'react';
import { 
  Book, 
  History, 
  User, 
  LogOut, 
  Scan, 
  RotateCcw, 
  Shield, 
  Users, 
  LayoutDashboard,
  CheckCircle2,
  Circle,
  Search,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface UserData {
  id: number;
  username: string;
  name: string;
  role: 'member' | 'president';
}

interface BookData {
  id: number;
  title: string;
  author: string;
  status: 'available' | 'borrowed';
  exhibition: string;
  image_url?: string;
}

interface Transaction {
  id: number;
  user_id: number;
  book_id: number;
  type: 'borrow' | 'return';
  timestamp: string;
  title?: string;
  user_name?: string;
}

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false }: any) => {
  const base = "px-4 py-2 rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants: any = {
    primary: "bg-black text-white hover:bg-zinc-800",
    secondary: "bg-white border border-zinc-200 text-zinc-900 hover:bg-zinc-50",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100",
    ghost: "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

const Input = ({ label, type = 'text', value, onChange, placeholder }: any) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">{label}</label>}
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
    />
  </div>
);

const Card = ({ children, className = "" }: any) => (
  <div className={`bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm ${className}`}>
    {children}
  </div>
);

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [view, setView] = useState<'login' | 'register' | 'dashboard' | 'books' | 'borrow' | 'history' | 'admin'>('login');
  
  // Data states
  const [books, setBooks] = useState<BookData[]>([]);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [members, setMembers] = useState<UserData[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  
  // Form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Admin Add Book states
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookExhibition, setNewBookExhibition] = useState('');
  const [newBookImage, setNewBookImage] = useState('');

  useEffect(() => {
    if (token) {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setView('dashboard');
      }
    }
  }, [token]);

  useEffect(() => {
    if (token && view !== 'login' && view !== 'register') {
      fetchData();
    }
  }, [view, token]);

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      if (view === 'books' || view === 'dashboard') {
        const res = await fetch('/api/books', { headers });
        const data = await res.json();
        setBooks(data);
      }
      
      if (view === 'history' || view === 'dashboard') {
        const res = await fetch('/api/history', { headers });
        const data = await res.json();
        setHistory(data);
      }

      if (user?.role === 'president') {
        if (view === 'admin') {
          const mRes = await fetch('/api/admin/members', { headers });
          const mData = await mRes.json();
          setMembers(mData);

          const tRes = await fetch('/api/admin/transactions', { headers });
          const tData = await tRes.json();
          setAllTransactions(tData);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setView('dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, name })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setView('login');
      setError('Registration successful! Please login.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setView('login');
  };

  const handleBorrow = async (bookId: number) => {
    try {
      const res = await fetch('/api/borrow', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bookId })
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/books', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          title: newBookTitle, 
          author: newBookAuthor, 
          exhibition: newBookExhibition,
          image_url: newBookImage
        })
      });
      if (res.ok) {
        setNewBookTitle('');
        setNewBookAuthor('');
        setNewBookExhibition('');
        setNewBookImage('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReturn = async (bookId: number) => {
    try {
      const res = await fetch('/api/return', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ bookId })
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (!user && (view === 'login' || view === 'register')) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-black text-white rounded-2xl mb-4">
              <Book size={32} />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">BookScan</h1>
            <p className="text-zinc-500">ระบบจัดการการสแกนคืนหนังสือ</p>
          </div>

          <Card>
            <form onSubmit={view === 'login' ? handleLogin : handleRegister} className="flex flex-col gap-4">
              <h2 className="text-lg font-semibold mb-2">
                {view === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
              </h2>
              
              {error && (
                <div className={`p-3 rounded-xl text-sm ${error.includes('successful') ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                  {error}
                </div>
              )}

              {view === 'register' && (
                <Input label="ชื่อ-นามสกุล" value={name} onChange={setName} placeholder="สมชาย ใจดี" />
              )}
              
              <Input label="ชื่อผู้ใช้" value={username} onChange={setUsername} placeholder="username" />
              <Input label="รหัสผ่าน" type="password" value={password} onChange={setPassword} placeholder="••••••••" />

              <Button disabled={loading} className="mt-2">
                {loading ? 'กำลังดำเนินการ...' : (view === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก')}
              </Button>

              <div className="text-center mt-2">
                <button 
                  type="button"
                  onClick={() => setView(view === 'login' ? 'register' : 'login')}
                  className="text-sm text-zinc-500 hover:text-black transition-colors"
                >
                  {view === 'login' ? 'ยังไม่มีบัญชี? สมัครสมาชิก' : 'มีบัญชีอยู่แล้ว? เข้าสู่ระบบ'}
                </button>
              </div>
            </form>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans flex flex-col">
      {/* Navigation */}
      <nav className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('dashboard')}>
            <div className="w-8 h-8 bg-black text-white rounded-lg flex items-center justify-center">
              <Book size={18} />
            </div>
            <span className="font-bold text-lg tracking-tight">BookScan</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-1 px-3 py-1.5 bg-zinc-100 rounded-full text-sm font-medium text-zinc-600">
              <User size={14} />
              {user?.name}
              {user?.role === 'president' && <Shield size={14} className="ml-1 text-amber-600" />}
            </div>
            <Button variant="ghost" onClick={handleLogout} className="p-2">
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Sidebar */}
          <aside className="md:col-span-1 flex flex-col gap-2">
            <NavItem active={view === 'dashboard'} icon={<LayoutDashboard size={18} />} label="หน้าแรก" onClick={() => setView('dashboard')} />
            <NavItem active={view === 'books'} icon={<Book size={18} />} label="รายการหนังสือ" onClick={() => setView('books')} />
            <NavItem active={view === 'borrow'} icon={<Scan size={18} />} label="ยืมหนังสือ" onClick={() => setView('borrow')} />
            <NavItem active={view === 'history'} icon={<History size={18} />} label="ประวัติการใช้งาน" onClick={() => setView('history')} />
            {user?.role === 'president' && (
              <NavItem active={view === 'admin'} icon={<Shield size={18} />} label="ผู้ดูแลระบบ" onClick={() => setView('admin')} />
            )}
          </aside>

          {/* Content Area */}
          <div className="md:col-span-3">
            <AnimatePresence mode="wait">
              {view === 'dashboard' && (
                <motion.div key="dashboard" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                  <div className="flex justify-between items-end">
                    <div>
                      <h2 className="text-2xl font-bold tracking-tight">สวัสดี, {user?.name}</h2>
                      <p className="text-zinc-500">ยินดีต้อนรับสู่ระบบจัดการหนังสือ</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <Card className="flex items-center gap-5 p-8 bg-gradient-to-br from-emerald-50 to-white border-emerald-100">
                      <div className="w-14 h-14 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200">
                        <CheckCircle2 size={28} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-emerald-600 uppercase tracking-widest">หนังสือว่าง</p>
                        <p className="text-4xl font-black text-zinc-900">{books.filter(b => b.status === 'available').length}</p>
                      </div>
                    </Card>
                    <Card className="flex items-center gap-5 p-8 bg-gradient-to-br from-amber-50 to-white border-amber-100">
                      <div className="w-14 h-14 bg-amber-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-amber-200">
                        <Scan size={28} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-amber-600 uppercase tracking-widest">ถูกยืมแล้ว</p>
                        <p className="text-4xl font-black text-zinc-900">{books.filter(b => b.status === 'borrowed').length}</p>
                      </div>
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-lg">หนังสือแนะนำ</h3>
                      <button onClick={() => setView('books')} className="text-sm text-zinc-500 hover:text-black font-medium">ดูทั้งหมด</button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                      {books.slice(0, 3).map(book => (
                        <div key={book.id} className="flex-shrink-0 w-40 space-y-2">
                          <div className="aspect-[3/4] rounded-xl overflow-hidden shadow-md border border-zinc-100">
                            <img src={book.image_url} alt={book.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                          <p className="text-sm font-bold truncate">{book.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-lg">ประวัติล่าสุด</h3>
                      <button onClick={() => setView('history')} className="text-sm text-zinc-500 hover:text-black font-medium">ดูทั้งหมด</button>
                    </div>
                    <div className="space-y-2">
                      {history.slice(0, 3).map(t => (
                        <div key={t.id} className="flex items-center justify-between p-4 bg-white border border-zinc-200 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${t.type === 'borrow' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                              {t.type === 'borrow' ? <Scan size={18} /> : <RotateCcw size={18} />}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{t.title}</p>
                              <p className="text-xs text-zinc-400">{new Date(t.timestamp).toLocaleString('th-TH')}</p>
                            </div>
                          </div>
                          <span className={`text-xs font-bold px-2 py-1 rounded-full uppercase ${t.type === 'borrow' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                            {t.type === 'borrow' ? 'ยืม' : 'คืน'}
                          </span>
                        </div>
                      ))}
                      {history.length === 0 && <p className="text-center py-8 text-zinc-400 text-sm">ยังไม่มีประวัติการใช้งาน</p>}
                    </div>
                  </div>
                </motion.div>
              )}

              {view === 'books' && (
                <motion.div key="books" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">รายการหนังสือ</h2>
                    <p className="text-zinc-500">หนังสือทั้งหมดในนิทรรศการ</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {books.map(book => (
                      <motion.div 
                        key={book.id} 
                        whileHover={{ y: -4 }}
                        className="group bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-black/5 transition-all"
                      >
                        <div className="aspect-[3/4] relative overflow-hidden bg-zinc-100">
                          {book.image_url ? (
                            <img src={book.image_url} alt={book.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-300">
                              <Book size={48} />
                            </div>
                          )}
                          <div className="absolute top-3 right-3">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-md shadow-sm ${book.status === 'available' ? 'bg-emerald-500/90 text-white' : 'bg-amber-500/90 text-white'}`}>
                              {book.status === 'available' ? 'พร้อมให้อ่าน' : 'ถูกยืมแล้ว'}
                            </span>
                          </div>
                        </div>
                        <div className="p-5 space-y-3">
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">{book.exhibition}</p>
                            <h3 className="font-bold text-zinc-900 leading-tight line-clamp-2 h-10">{book.title}</h3>
                            <p className="text-sm text-zinc-500 truncate">{book.author}</p>
                          </div>
                          <div className="pt-2">
                            {book.status === 'available' ? (
                              <Button onClick={() => handleBorrow(book.id)} className="w-full py-2.5">
                                <Scan size={16} />
                                ยืมหนังสือ
                              </Button>
                            ) : (
                              <Button variant="secondary" onClick={() => handleReturn(book.id)} className="w-full py-2.5">
                                <RotateCcw size={16} />
                                คืนหนังสือ
                              </Button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {view === 'borrow' && (
                <motion.div key="borrow" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">ยืมหนังสือ</h2>
                    <p className="text-zinc-500">เลือกหนังสือที่ต้องการยืมหรือคืน</p>
                  </div>

                  <Card className="flex flex-col items-center justify-center py-12 border-dashed border-2 bg-zinc-50/50">
                    <div className="w-24 h-24 bg-white shadow-xl shadow-black/5 text-black rounded-3xl flex items-center justify-center mb-6 border border-zinc-100">
                      <Scan size={48} />
                    </div>
                    <div className="w-full max-w-sm space-y-6">
                      <div className="text-center">
                        <h3 className="text-xl font-bold tracking-tight">เลือกหนังสือที่ต้องการ</h3>
                        <p className="text-zinc-500 text-sm mt-1">คลิกที่รายการด้านล่างเพื่อดำเนินการ ยืม หรือ คืน</p>
                      </div>
                      <div className="space-y-3">
                        {books.map(book => (
                          <button 
                            key={book.id}
                            onClick={() => book.status === 'available' ? handleBorrow(book.id) : handleReturn(book.id)}
                            className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center justify-between hover:bg-white hover:border-black transition-all group"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-12 bg-zinc-200 rounded overflow-hidden">
                                {book.image_url && <img src={book.image_url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                              </div>
                              <span className="font-medium text-sm">{book.title}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${book.status === 'available' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {book.status === 'available' ? 'ยืม' : 'คืน'}
                              </span>
                              <ChevronRight size={14} className="text-zinc-300 group-hover:text-black" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )}

              {view === 'history' && (
                <motion.div key="history" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">ประวัติการใช้งาน</h2>
                    <p className="text-zinc-500">รายการยืมและคืนหนังสือของคุณ</p>
                  </div>

                  <div className="space-y-3">
                    {history.map(t => (
                      <div key={t.id} className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${t.type === 'borrow' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                            {t.type === 'borrow' ? <Scan size={18} /> : <RotateCcw size={18} />}
                          </div>
                          <div>
                            <p className="font-bold">{t.title}</p>
                            <p className="text-xs text-zinc-500">{new Date(t.timestamp).toLocaleString('th-TH')}</p>
                          </div>
                        </div>
                        <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${t.type === 'borrow' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                          {t.type === 'borrow' ? 'ยืม' : 'คืน'}
                        </span>
                      </div>
                    ))}
                    {history.length === 0 && (
                      <div className="text-center py-20 text-zinc-400">
                        <History size={48} className="mx-auto mb-4 opacity-20" />
                        <p>ยังไม่มีประวัติการใช้งาน</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {view === 'admin' && user?.role === 'president' && (
                <motion.div key="admin" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">แผงควบคุมผู้ดูแลระบบ</h2>
                    <p className="text-zinc-500">จัดการสมาชิกและดูประวัติทั้งหมด</p>
                  </div>

                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Users size={20} className="text-zinc-400" />
                      <h3 className="font-bold text-lg">สมาชิกทั้งหมด ({members.length})</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {members.map(m => (
                        <Card key={m.id} className="p-4 flex items-center gap-4">
                          <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-500">
                            <User size={20} />
                          </div>
                          <div>
                            <p className="font-bold text-sm">{m.name}</p>
                            <p className="text-xs text-zinc-500">@{m.username}</p>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <History size={20} className="text-zinc-400" />
                      <h3 className="font-bold text-lg">ประวัติการใช้งานทั้งหมด</h3>
                    </div>
                    <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-zinc-50 border-b border-zinc-200">
                          <tr>
                            <th className="px-6 py-3 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">ผู้ใช้งาน</th>
                            <th className="px-6 py-3 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">หนังสือ</th>
                            <th className="px-6 py-3 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">ประเภท</th>
                            <th className="px-6 py-3 font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">เวลา</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {allTransactions.map(t => (
                            <tr key={t.id} className="hover:bg-zinc-50 transition-colors">
                              <td className="px-6 py-4 font-medium">{t.user_name}</td>
                              <td className="px-6 py-4 text-zinc-600">{t.title}</td>
                              <td className="px-6 py-4">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${t.type === 'borrow' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                                  {t.type === 'borrow' ? 'ยืม' : 'คืน'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-zinc-400 text-xs">{new Date(t.timestamp).toLocaleString('th-TH')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Book size={20} className="text-zinc-400" />
                      <h3 className="font-bold text-lg">เพิ่มหนังสือใหม่</h3>
                    </div>
                    <Card>
                      <form onSubmit={handleAddBook} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input label="ชื่อหนังสือ" value={newBookTitle} onChange={setNewBookTitle} placeholder="เช่น The Great Gatsby" />
                        <Input label="ผู้เขียน" value={newBookAuthor} onChange={setNewBookAuthor} placeholder="เช่น F. Scott Fitzgerald" />
                        <Input label="นิทรรศการ" value={newBookExhibition} onChange={setNewBookExhibition} placeholder="เช่น Classic Literature" />
                        <Input label="URL รูปภาพ (เลือกได้)" value={newBookImage} onChange={setNewBookImage} placeholder="https://..." />
                        <div className="sm:col-span-2 flex justify-end">
                          <Button type="submit" className="w-full sm:w-auto">เพิ่มหนังสือ</Button>
                        </div>
                      </form>
                    </Card>
                  </section>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-zinc-200 py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <p className="text-sm text-zinc-400">© 2026 BookScan System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function NavItem({ active, icon, label, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
        active 
          ? 'bg-black text-white shadow-md shadow-black/10' 
          : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
