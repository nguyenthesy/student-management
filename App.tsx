import React, { useEffect, useState, useCallback } from "react";
import { TelegramService } from "./services/telegramService";
import { AppState } from "./types";
import { Dashboard } from "./components/Dashboard";
import { Students } from "./components/Students";
import { Classes } from "./components/Classes";
import { Login } from "./components/Login";
import {
    LayoutDashboard,
    GraduationCap,
    CalendarDays,
    Menu,
    Moon,
    Sun,
    Cloud,
    CheckCircle2,
    AlertCircle,
    RefreshCcw,
    LogOut,
} from "lucide-react";

// Initial Empty State
const INITIAL_STATE: AppState = {
    classes: [],
    students: [],
    attendance: [],
    lastUpdated: Date.now(),
};

export default function App() {
    // Authentication State
    const [user, setUser] = useState<string | null>(
        localStorage.getItem("tutor_user")
    );

    // Application Data State
    const [data, setData] = useState<AppState>(INITIAL_STATE);

    // UI State
    const [currentView, setCurrentView] = useState<
        "dashboard" | "students" | "classes"
    >("dashboard");
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [syncStatus, setSyncStatus] = useState<"idle" | "success" | "error">(
        "idle"
    );

    // Load Data function
    const loadData = useCallback(async (showLoadingUI = true) => {
        if (showLoadingUI) setIsLoading(true);
        try {
            const remoteData = await TelegramService.fetchState();
            if (remoteData) {
                setData(remoteData);
                setSyncStatus("idle");
            }
        } catch (e) {
            console.error("Error loading initial data", e);
            setSyncStatus("error");
        } finally {
            if (showLoadingUI) setIsLoading(false);
        }
    }, []);

    // Load Data ONLY if user is logged in
    useEffect(() => {
        if (user) {
            loadData(true);
        }
    }, [user, loadData]);

    // Handle Login
    const handleLogin = (username: string) => {
        localStorage.setItem("tutor_user", username);
        setUser(username);
    };

    // Handle Logout
    const handleLogout = () => {
        if (confirm("Bạn có chắc chắn muốn đăng xuất?")) {
            localStorage.removeItem("tutor_user");
            setUser(null);
            setData(INITIAL_STATE); // Clear sensitive data from memory
        }
    };

    // Sync Data to Telegram
    const handleUpdate = async (newData: AppState) => {
        const updatedState = { ...newData, lastUpdated: Date.now() };
        setData(updatedState); // Optimistic UI update

        setIsSaving(true);
        setSyncStatus("idle");

        // Fire and forget mechanism for better UX, or await if critical
        const success = await TelegramService.saveState(updatedState);

        setIsSaving(false);
        setSyncStatus(success ? "success" : "error");

        if (success) {
            setTimeout(() => setSyncStatus("idle"), 3000);
        }
    };

    // Theme Toggle
    const toggleTheme = () => {
        setIsDarkMode(!isDarkMode);
        if (document.documentElement.classList.contains("dark")) {
            document.documentElement.classList.remove("dark");
        } else {
            document.documentElement.classList.add("dark");
        }
    };

    // Render Login Screen if not authenticated
    if (!user) {
        return (
            <div className={isDarkMode ? "dark" : ""}>
                <Login onLogin={handleLogin} />
            </div>
        );
    }

    // Render Loading Screen
    if (isLoading) {
        return (
            <div
                className={`min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 transition-colors duration-300 ${
                    isDarkMode ? "dark" : ""
                }`}
            >
                <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="animate-pulse font-medium">
                    Xin chào,{" "}
                    <span className="text-primary-600 font-bold">{user}</span>
                </p>
                <p className="text-sm text-slate-400 mt-2">
                    Đang tải dữ liệu...
                </p>
            </div>
        );
    }

    const NavItem = ({
        view,
        icon: Icon,
        label,
    }: {
        view: typeof currentView;
        icon: any;
        label: string;
    }) => (
        <button
            onClick={() => {
                setCurrentView(view);
                setIsSidebarOpen(false);
            }}
            className={`flex items-center w-full p-3 rounded-xl transition-all mb-2 ${
                currentView === view
                    ? "bg-primary-600 text-white shadow-lg shadow-primary-500/30"
                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
        >
            <Icon size={20} className="mr-3" />
            <span className="font-medium">{label}</span>
        </button>
    );

    return (
        <div
            className={`min-h-screen flex bg-slate-50 dark:bg-slate-900 transition-colors duration-300 ${
                isDarkMode ? "dark" : ""
            }`}
        >
            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                ></div>
            )}

            {/* Sidebar */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 p-6 transform transition-transform duration-300 ${
                    isSidebarOpen
                        ? "translate-x-0"
                        : "-translate-x-full lg:translate-x-0"
                }`}
            >
                <div className="flex items-center mb-10 text-primary-600 dark:text-primary-500">
                    <GraduationCap size={32} />
                    <h1 className="text-2xl font-bold ml-2 tracking-tight">
                        Student Manager
                    </h1>
                </div>

                <nav>
                    <NavItem
                        view="dashboard"
                        icon={LayoutDashboard}
                        label="Tổng Quan"
                    />
                    <NavItem
                        view="classes"
                        icon={CalendarDays}
                        label="Quản lý Lớp Học & Điểm Danh"
                    />
                    <NavItem
                        view="students"
                        icon={GraduationCap}
                        label="DS Học Sinh"
                    />
                </nav>

                <div className="absolute bottom-6 left-6 right-6">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold uppercase text-slate-400">
                                Trạng thái Sync
                            </span>
                            {isSaving ? (
                                <Cloud
                                    className="animate-bounce text-primary-500"
                                    size={16}
                                />
                            ) : syncStatus === "success" ? (
                                <CheckCircle2
                                    className="text-green-500"
                                    size={16}
                                />
                            ) : syncStatus === "error" ? (
                                <AlertCircle
                                    className="text-red-500"
                                    size={16}
                                />
                            ) : (
                                <Cloud className="text-slate-400" size={16} />
                            )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                            ID: {data.lastUpdated}
                        </p>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                {/* Top Header */}
                <header className="h-16 flex items-center justify-between px-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-100 dark:border-slate-800 sticky top-0 z-30">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setIsSidebarOpen(true)}
                            className="lg:hidden text-slate-500"
                        >
                            <Menu size={24} />
                        </button>
                        {/* Show user info on desktop */}
                        <div className="hidden md:flex flex-col">
                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                Xin chào, {user}
                            </span>
                            <span className="text-xs text-slate-400">
                                Giáo viên
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center ml-auto gap-3">
                        <button
                            onClick={() => loadData(true)}
                            title="Tải lại dữ liệu"
                            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
                        >
                            <RefreshCcw size={20} />
                        </button>

                        <button
                            onClick={toggleTheme}
                            title="Chế độ Sáng/Tối"
                            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
                        >
                            {isDarkMode ? (
                                <Sun size={20} />
                            ) : (
                                <Moon size={20} />
                            )}
                        </button>

                        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>

                        <button
                            onClick={handleLogout}
                            title="Đăng xuất"
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400 transition-colors text-sm font-medium"
                        >
                            <LogOut size={18} />
                            <span className="hidden md:inline">Thoát</span>
                        </button>
                    </div>
                </header>

                {/* View Content */}
                <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
                    <div className="max-w-6xl mx-auto">
                        {currentView === "dashboard" && (
                            <Dashboard data={data} />
                        )}
                        {currentView === "students" && (
                            <Students data={data} onUpdate={handleUpdate} />
                        )}
                        {currentView === "classes" && (
                            <Classes data={data} onUpdate={handleUpdate} />
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
