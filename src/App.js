import React, { useState, useMemo, useEffect } from "react";
import {
  Activity,
  DollarSign,
  Package,
  Plus,
  Trash2,
  TrendingUp,
  Save,
  ArrowLeft,
  CalendarDays,
  Archive,
  History,
  LogOut,
} from "lucide-react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithCustomToken,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  setDoc,
  getDocs,
} from "firebase/firestore";

// 1. CẤU HÌNH KÉT SẮT FIREBASE (CỦA RIÊNG BẠN)
const firebaseConfig = {
  apiKey: "AIzaSyBeoz3qzQt03yEA1-JDeAqiIUne3sSgLq4",
  authDomain: "manager-clawmachine.firebaseapp.com",
  projectId: "manager-clawmachine",
  storageBucket: "manager-clawmachine.firebasestorage.app",
  messagingSenderId: "616866312525",
  appId: "1:616866312525:web:c8e0b22617a1a2535a0704",
  measurementId: "G-0MGQQFKKH3",
};

// Khởi tạo kết nối
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Định danh ứng dụng để lưu trữ data
const appId = "manager-clawmachine";

export default function App() {
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // States cho Máy
  const [machines, setMachines] = useState([]);
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [showAddMachineForm, setShowAddMachineForm] = useState(false);
  const [newMachineName, setNewMachineName] = useState("");
  const [machineLogs, setMachineLogs] = useState([]);
  const [editValues, setEditValues] = useState({});
  const [machineRent, setMachineRent] = useState("");

  // States cho Kho (Inventory)
  const [inventoryItems, setInventoryItems] = useState([]);
  const [inventoryLogs, setInventoryLogs] = useState([]);
  const [selectedInventoryItem, setSelectedInventoryItem] = useState(null);
  const [showAddInventoryForm, setShowAddInventoryForm] = useState(false);
  const [newInventoryItem, setNewInventoryItem] = useState({
    itemCode: "",
    itemName: "",
  });
  const [newImportLog, setNewImportLog] = useState({
    quantity: "",
    costPrice: "",
    importDate: new Date().toISOString().split("T")[0],
  });

  // States chung
  const [activeTab, setActiveTab] = useState("machines");
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
  });
  const [isGeneratingMock, setIsGeneratingMock] = useState(false);

  // States cho Tab Lịch sử
  const [historyMonth, setHistoryMonth] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
  });
  const [historyData, setHistoryData] = useState({ stats: null, machines: [] });
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // States cho Biểu đồ
  const [dashboardChartData, setDashboardChartData] = useState([]);
  const [isChartLoading, setIsChartLoading] = useState(false);

  // 2. XÁC THỰC ĐĂNG NHẬP
  useEffect(() => {
    const initAuth = async () => {
      // Hỗ trợ môi trường preview (nếu có token)
      if (typeof __initial_auth_token !== "undefined" && __initial_auth_token) {
        try {
          await signInWithCustomToken(auth, __initial_auth_token);
        } catch (e) {}
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
      alert("Đăng nhập thất bại: " + error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setMachines([]);
      setInventoryItems([]);
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
    }
  };

  // Màn hình Login
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Đang tải hệ thống...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
          <div className="bg-indigo-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <Package className="text-indigo-600 w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            HT ClawMachine
          </h1>
          <p className="text-slate-500 mb-8 text-sm">
            Hệ thống quản trị doanh thu & Kho hàng. Vui lòng đăng nhập để tiếp
            tục.
          </p>
          <button
            onClick={handleGoogleLogin}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <svg
              className="w-5 h-5 bg-white rounded-full p-0.5"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Đăng nhập bằng Google
          </button>
          <p className="text-xs text-slate-400 mt-6">
            Dữ liệu được lưu trữ độc lập và bảo mật riêng tư 100%.
          </p>
        </div>
      </div>
    );
  }

  // 3. FETCH DỮ LIỆU TỪ FIREBASE (LƯU VÀO users/{user.uid})
  useEffect(() => {
    if (!user) return;
    const machinesRef = collection(
      db,
      "artifacts",
      appId,
      "users",
      user.uid,
      "machines"
    );
    const unsubscribe = onSnapshot(
      machinesRef,
      (snapshot) => {
        const machinesData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        machinesData.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        setMachines(machinesData);
        if (selectedMachine) {
          const updated = machinesData.find((m) => m.id === selectedMachine.id);
          if (updated) setSelectedMachine(updated);
        }
      },
      (error) => console.error("Lỗi khi tải máy:", error)
    );
    return () => unsubscribe();
  }, [user, selectedMachine?.id]);

  useEffect(() => {
    if (selectedMachine) setMachineRent(selectedMachine.rent || "");
  }, [selectedMachine]);

  useEffect(() => {
    if (!user || !selectedMachine) return;
    const logsRef = collection(
      db,
      "artifacts",
      appId,
      "users",
      user.uid,
      "machines",
      selectedMachine.id,
      "logs"
    );
    const unsubscribe = onSnapshot(
      logsRef,
      (snapshot) => {
        const logsData = snapshot.docs.map((doc) => doc.data());
        logsData.sort((a, b) => a.date.localeCompare(b.date));
        setMachineLogs(logsData);
      },
      (error) => console.error("Lỗi khi tải logs máy:", error)
    );
    return () => unsubscribe();
  }, [user, selectedMachine]);

  useEffect(() => {
    if (!user) return;
    const itemsRef = collection(
      db,
      "artifacts",
      appId,
      "users",
      user.uid,
      "inventoryItems"
    );
    const unsubscribe = onSnapshot(
      itemsRef,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setInventoryItems(data);
      },
      (error) => console.error("Lỗi khi tải mã hàng:", error)
    );
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const logsRef = collection(
      db,
      "artifacts",
      appId,
      "users",
      user.uid,
      "inventoryLogs"
    );
    const unsubscribe = onSnapshot(
      logsRef,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        data.sort((a, b) => new Date(b.importDate) - new Date(a.importDate));
        setInventoryLogs(data);
      },
      (error) => console.error("Lỗi khi tải lịch sử nhập:", error)
    );
    return () => unsubscribe();
  }, [user]);

  // TỔNG HỢP DỮ LIỆU BIỂU ĐỒ TRANG CHỦ
  useEffect(() => {
    if (
      !user ||
      activeTab !== "machines" ||
      selectedMachine ||
      machines.length === 0
    )
      return;

    let isMounted = true;
    const fetchAllLogsForChart = async () => {
      setIsChartLoading(true);
      try {
        const allMachinesLogs = [];
        for (const m of machines) {
          const logsSnap = await getDocs(
            collection(
              db,
              "artifacts",
              appId,
              "users",
              user.uid,
              "machines",
              m.id,
              "logs"
            )
          );
          const logs = logsSnap.docs.map((d) => ({
            machineId: m.id,
            ...d.data(),
          }));
          allMachinesLogs.push(...logs);
        }

        if (!isMounted) return;

        const [yearStr, monthStr] = currentMonth.split("-");
        const year = parseInt(yearStr);
        const month = parseInt(monthStr);
        const daysInMonth = new Date(year, month, 0).getDate();

        const dailyData = [];

        for (let i = 1; i <= daysInMonth; i++) {
          const dateStr = `${yearStr}-${monthStr}-${String(i).padStart(
            2,
            "0"
          )}`;
          let dailyRev = 0;
          let dailyCost = 0;

          for (const m of machines) {
            const mLogs = allMachinesLogs
              .filter((l) => l.machineId === m.id)
              .sort((a, b) => a.date.localeCompare(b.date));
            const pastLogs = mLogs.filter((l) => l.date < dateStr);
            let prevIn = 0,
              prevOut = 0;
            if (pastLogs.length > 0) {
              const lastPast = pastLogs[pastLogs.length - 1];
              prevIn = Number(lastPast.inEnd) || 0;
              prevOut = Number(lastPast.outEnd) || 0;
            }

            const currentLog = mLogs.find((l) => l.date === dateStr);
            if (currentLog) {
              const hasIn =
                currentLog.inEnd !== undefined && currentLog.inEnd !== "";
              const hasOut =
                currentLog.outEnd !== undefined && currentLog.outEnd !== "";
              const currentIn = hasIn ? Number(currentLog.inEnd) : prevIn;
              const currentOut = hasOut ? Number(currentLog.outEnd) : prevOut;

              const inDiff = hasIn ? Math.max(0, currentIn - prevIn) : 0;
              const outDiff = hasOut ? Math.max(0, currentOut - prevOut) : 0;

              const rev = inDiff * 5000;
              const unitCost =
                inventoryItems.find((item) => item.itemCode === m.itemCode)
                  ?.latestCostPrice || 0;
              const cost = outDiff * unitCost;

              dailyRev += rev;
              dailyCost += cost;
            }
          }
          dailyData.push({
            day: i,
            dateStr,
            revenue: dailyRev,
            cost: dailyCost,
            profit: dailyRev - dailyCost,
          });
        }
        setDashboardChartData(dailyData);
      } catch (e) {
        console.error("Lỗi tạo chart data:", e);
      }
      if (isMounted) setIsChartLoading(false);
    };

    fetchAllLogsForChart();
    return () => {
      isMounted = false;
    };
  }, [
    user,
    activeTab,
    selectedMachine,
    machines,
    currentMonth,
    inventoryItems,
    appId,
  ]);

  const stats = useMemo(() => {
    let totalRevenue = 0,
      totalPrizeCost = 0,
      totalRent = 0;
    machines.forEach((m) => {
      totalRevenue += Number(m.revenue || 0);
      totalPrizeCost += Number(m.prizeCost || 0);
      totalRent += Number(m.rent || 0);
    });
    const totalCost = totalPrizeCost + totalRent;
    const totalProfit = totalRevenue - totalCost;
    return { totalRevenue, totalCost, totalProfit, count: machines.length };
  }, [machines]);

  const formatVND = (amount) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);

  // Fetch dữ liệu báo cáo cho Tab Lịch Sử
  useEffect(() => {
    if (!user || activeTab !== "history") return;

    const fetchHistory = async () => {
      setIsLoadingHistory(true);
      try {
        const mList = [];
        let totalRev = 0,
          totalPrize = 0,
          totalRent = 0;

        for (const m of machines) {
          const logsSnap = await getDocs(
            collection(
              db,
              "artifacts",
              appId,
              "users",
              user.uid,
              "machines",
              m.id,
              "logs"
            )
          );
          const allLogs = logsSnap.docs
            .map((d) => d.data())
            .sort((a, b) => a.date.localeCompare(b.date));

          let prevIn = 0,
            prevOut = 0;
          const logsBefore = allLogs.filter(
            (l) => l.date < `${historyMonth}-00`
          );
          logsBefore.forEach((l) => {
            if (l.inEnd !== undefined && l.inEnd !== "")
              prevIn = Number(l.inEnd);
            if (l.outEnd !== undefined && l.outEnd !== "")
              prevOut = Number(l.outEnd);
          });

          let lastIn = prevIn,
            lastOut = prevOut;
          const logsDuring = allLogs.filter(
            (l) =>
              l.date >= `${historyMonth}-00` && l.date <= `${historyMonth}-31`
          );
          logsDuring.forEach((l) => {
            if (l.inEnd !== undefined && l.inEnd !== "")
              lastIn = Number(l.inEnd);
            if (l.outEnd !== undefined && l.outEnd !== "")
              lastOut = Number(l.outEnd);
          });

          const inDiff = Math.max(0, lastIn - prevIn);
          const outDiff = Math.max(0, lastOut - prevOut);

          const mRev = inDiff * 5000;
          const unitCost =
            inventoryItems.find((i) => i.itemCode === m.itemCode)
              ?.latestCostPrice || 0;
          const mPrize = outDiff * unitCost;
          const mRent = m.rent || 0;

          totalRev += mRev;
          totalPrize += mPrize;
          totalRent += mRent;

          mList.push({
            ...m,
            monthRev: mRev,
            monthPrize: mPrize,
            monthRent: mRent,
            monthProfit: mRev - mPrize - mRent,
          });
        }
        setHistoryData({
          stats: {
            totalRev,
            totalCost: totalPrize + totalRent,
            totalProfit: totalRev - totalPrize - totalRent,
          },
          machines: mList,
        });
      } catch (e) {
        console.error(e);
      }
      setIsLoadingHistory(false);
    };

    fetchHistory();
  }, [user, activeTab, historyMonth, machines, inventoryItems, appId]);

  // === CÁC HÀM XỬ LÝ MÁY ===
  const handleAddMachine = async (e) => {
    e.preventDefault();
    if (!newMachineName || !user) return;
    try {
      await addDoc(
        collection(db, "artifacts", appId, "users", user.uid, "machines"),
        {
          machineCode: newMachineName,
          revenue: 0,
          prizeCost: 0,
          rent: 0,
          createdAt: new Date().toISOString(),
        }
      );
      setNewMachineName("");
      setShowAddMachineForm(false);
    } catch (error) {
      console.error("Lỗi thêm máy:", error);
    }
  };

  const handleDeleteMachine = async (e, id) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await deleteDoc(
        doc(db, "artifacts", appId, "users", user.uid, "machines", id)
      );
      if (selectedMachine?.id === id) setSelectedMachine(null);
    } catch (error) {
      console.error("Lỗi xóa máy:", error);
    }
  };

  const handleSaveMachineRent = async () => {
    if (!user || !selectedMachine) return;
    const newRent = Number(machineRent) || 0;
    if (newRent === (selectedMachine.rent || 0)) return;
    try {
      await updateDoc(
        doc(
          db,
          "artifacts",
          appId,
          "users",
          user.uid,
          "machines",
          selectedMachine.id
        ),
        { rent: newRent }
      );
      setSelectedMachine({ ...selectedMachine, rent: newRent });
    } catch (error) {
      console.error("Lỗi cập nhật phí mặt bằng:", error);
    }
  };

  const handleMachineItemChange = async (e) => {
    const newItemCode = e.target.value;
    if (!user || !selectedMachine) return;
    try {
      const unitCost =
        inventoryItems.find((i) => i.itemCode === newItemCode)
          ?.latestCostPrice || 0;
      const allLogsRef = collection(
        db,
        "artifacts",
        appId,
        "users",
        user.uid,
        "machines",
        selectedMachine.id,
        "logs"
      );
      const snap = await getDocs(allLogsRef);
      const allLogs = snap.docs
        .map((d) => d.data())
        .sort((a, b) => a.date.localeCompare(b.date));

      let totalOutDiff = 0,
        prevOut = 0;
      allLogs.forEach((log) => {
        const hasOut =
          log.outEnd !== undefined && log.outEnd !== null && log.outEnd !== "";
        const currentOut = hasOut ? Number(log.outEnd) : prevOut;
        if (!log.date.endsWith("-00") && hasOut)
          totalOutDiff += Math.max(0, currentOut - prevOut);
        if (hasOut) prevOut = currentOut;
      });

      const newTotalPrizeCost = totalOutDiff * unitCost;
      await updateDoc(
        doc(
          db,
          "artifacts",
          appId,
          "users",
          user.uid,
          "machines",
          selectedMachine.id
        ),
        { itemCode: newItemCode, prizeCost: newTotalPrizeCost }
      );
      setSelectedMachine({
        ...selectedMachine,
        itemCode: newItemCode,
        prizeCost: newTotalPrizeCost,
      });
    } catch (error) {
      console.error("Lỗi cập nhật mã hàng:", error);
    }
  };

  const handleSaveDailyLog = async (dateStr) => {
    if (!user || !selectedMachine) return;
    const updates = editValues[dateStr];
    if (!updates) return;

    try {
      await setDoc(
        doc(
          db,
          "artifacts",
          appId,
          "users",
          user.uid,
          "machines",
          selectedMachine.id,
          "logs",
          dateStr
        ),
        { date: dateStr, ...updates },
        { merge: true }
      );
      setEditValues((prev) => {
        const next = { ...prev };
        delete next[dateStr];
        return next;
      });

      const snap = await getDocs(
        collection(
          db,
          "artifacts",
          appId,
          "users",
          user.uid,
          "machines",
          selectedMachine.id,
          "logs"
        )
      );
      const allLogs = snap.docs
        .map((d) => d.data())
        .sort((a, b) => a.date.localeCompare(b.date));

      let totalRev = 0,
        totalPrize = 0,
        prevIn = 0,
        prevOut = 0;
      const unitCost =
        inventoryItems.find((i) => i.itemCode === selectedMachine.itemCode)
          ?.latestCostPrice || 0;

      allLogs.forEach((log) => {
        const hasIn =
          log.inEnd !== undefined && log.inEnd !== null && log.inEnd !== "";
        const hasOut =
          log.outEnd !== undefined && log.outEnd !== null && log.outEnd !== "";
        const currentIn = hasIn ? Number(log.inEnd) : prevIn;
        const currentOut = hasOut ? Number(log.outEnd) : prevOut;

        if (!log.date.endsWith("-00")) {
          totalRev += (hasIn ? Math.max(0, currentIn - prevIn) : 0) * 5000;
          totalPrize +=
            (hasOut ? Math.max(0, currentOut - prevOut) : 0) * unitCost;
        }
        if (hasIn) prevIn = currentIn;
        if (hasOut) prevOut = currentOut;
      });

      await updateDoc(
        doc(
          db,
          "artifacts",
          appId,
          "users",
          user.uid,
          "machines",
          selectedMachine.id
        ),
        { revenue: totalRev, prizeCost: totalPrize }
      );
    } catch (error) {
      console.error("Lỗi cập nhật đồng hồ ngày:", error);
    }
  };

  // === CÁC HÀM XỬ LÝ KHO (INVENTORY) ===
  const handleAddInventoryItem = async (e) => {
    e.preventDefault();
    if (!newInventoryItem.itemCode || !newInventoryItem.itemName || !user)
      return;
    try {
      await addDoc(
        collection(db, "artifacts", appId, "users", user.uid, "inventoryItems"),
        {
          itemCode: newInventoryItem.itemCode,
          itemName: newInventoryItem.itemName,
          latestCostPrice: 0,
          createdAt: new Date().toISOString(),
        }
      );
      setNewInventoryItem({ itemCode: "", itemName: "" });
      setShowAddInventoryForm(false);
    } catch (error) {
      console.error("Lỗi thêm mã hàng:", error);
    }
  };

  const handleDeleteInventoryItem = async (e, id) => {
    e.stopPropagation();
    if (!user) return;
    try {
      await deleteDoc(
        doc(db, "artifacts", appId, "users", user.uid, "inventoryItems", id)
      );
      if (selectedInventoryItem?.id === id) setSelectedInventoryItem(null);
    } catch (error) {
      console.error("Lỗi xóa mã hàng:", error);
    }
  };

  const handleAddImportLog = async (e) => {
    e.preventDefault();
    if (
      !newImportLog.quantity ||
      !newImportLog.costPrice ||
      !user ||
      !selectedInventoryItem
    )
      return;
    try {
      await addDoc(
        collection(db, "artifacts", appId, "users", user.uid, "inventoryLogs"),
        {
          itemId: selectedInventoryItem.id,
          itemCode: selectedInventoryItem.itemCode,
          quantity: Number(newImportLog.quantity),
          costPrice: Number(newImportLog.costPrice),
          importDate: newImportLog.importDate,
          createdAt: new Date().toISOString(),
        }
      );

      await updateDoc(
        doc(
          db,
          "artifacts",
          appId,
          "users",
          user.uid,
          "inventoryItems",
          selectedInventoryItem.id
        ),
        {
          latestCostPrice: Number(newImportLog.costPrice),
        }
      );

      setNewImportLog({ ...newImportLog, quantity: "", costPrice: "" });
    } catch (error) {
      console.error("Lỗi nhập hàng:", error);
    }
  };

  const handleDeleteImportLog = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(
        doc(db, "artifacts", appId, "users", user.uid, "inventoryLogs", id)
      );
    } catch (error) {
      console.error("Lỗi xóa lịch sử nhập:", error);
    }
  };

  // Data mẫu
  const handleGenerateMockData = async () => {
    if (!user) return;
    setIsGeneratingMock(true);
    try {
      const [yearStr, monthStr] = currentMonth.split("-");

      const invRef = collection(
        db,
        "artifacts",
        appId,
        "users",
        user.uid,
        "inventoryItems"
      );
      const i1 = await addDoc(invRef, {
        itemCode: "G-DAU",
        itemName: "Gấu dâu tây 20cm",
        latestCostPrice: 30000,
        createdAt: new Date().toISOString(),
      });
      const i2 = await addDoc(invRef, {
        itemCode: "K-CAPY",
        itemName: "Móc khóa Capybara",
        latestCostPrice: 15000,
        createdAt: new Date().toISOString(),
      });

      const logsInvRef = collection(
        db,
        "artifacts",
        appId,
        "users",
        user.uid,
        "inventoryLogs"
      );
      await addDoc(logsInvRef, {
        itemId: i1.id,
        itemCode: "G-DAU",
        quantity: 100,
        costPrice: 30000,
        importDate: `${yearStr}-${monthStr}-01`,
        createdAt: new Date().toISOString(),
      });
      await addDoc(logsInvRef, {
        itemId: i2.id,
        itemCode: "K-CAPY",
        quantity: 200,
        costPrice: 15000,
        importDate: `${yearStr}-${monthStr}-02`,
        createdAt: new Date().toISOString(),
      });

      const machinesRef = collection(
        db,
        "artifacts",
        appId,
        "users",
        user.uid,
        "machines"
      );
      const m1 = await addDoc(machinesRef, {
        machineCode: "Máy 01 - Siêu thị X",
        itemCode: "G-DAU",
        rent: 1000000,
        revenue: 150000,
        prizeCost: 60000,
        createdAt: new Date().toISOString(),
      });

      const logsRef = collection(
        db,
        "artifacts",
        appId,
        "users",
        user.uid,
        "machines",
        m1.id,
        "logs"
      );
      await setDoc(doc(logsRef, `${yearStr}-${monthStr}-00`), {
        date: `${yearStr}-${monthStr}-00`,
        inEnd: 5000,
        outEnd: 200,
      });
      await setDoc(doc(logsRef, `${yearStr}-${monthStr}-01`), {
        date: `${yearStr}-${monthStr}-01`,
        inEnd: 5020,
        outEnd: 201,
      });
      await setDoc(doc(logsRef, `${yearStr}-${monthStr}-02`), {
        date: `${yearStr}-${monthStr}-02`,
        inEnd: 5030,
        outEnd: 202,
      });
      await setDoc(doc(logsRef, `${yearStr}-${monthStr}-05`), {
        date: `${yearStr}-${monthStr}-05`,
        inEnd: 5080,
        outEnd: 208,
      });
    } catch (e) {
      console.error(e);
    }
    setIsGeneratingMock(false);
  };

  // RENDER QUẢN LÝ MÁY & BIỂU ĐỒ
  const renderMachineList = () => (
    <>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-8 animate-in fade-in slide-in-from-bottom-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              Biểu đồ Biến động Tháng
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Theo dõi Doanh thu & Lãi gộp từng ngày của toàn bộ hệ thống
            </p>
          </div>
          <div className="flex items-center gap-2 border border-slate-300 bg-white rounded-lg px-3 py-1.5 shadow-sm">
            <CalendarDays className="text-slate-400" size={18} />
            <input
              type="month"
              value={currentMonth}
              onChange={(e) => setCurrentMonth(e.target.value)}
              className="text-sm focus:outline-none bg-transparent text-slate-700 font-medium cursor-pointer"
            />
          </div>
        </div>

        {isChartLoading ? (
          <div className="h-48 md:h-64 flex items-center justify-center text-slate-400 text-sm">
            Đang tổng hợp dữ liệu...
          </div>
        ) : (
          <>
            <div className="w-full h-48 md:h-64 flex items-end gap-1 md:gap-2 pt-8 border-b border-slate-200 relative overflow-x-auto">
              <div className="min-w-[600px] w-full h-full flex items-end gap-1 md:gap-2">
                {(() => {
                  const maxVal = Math.max(
                    100000,
                    ...dashboardChartData.map((d) =>
                      Math.max(d.revenue, d.profit)
                    )
                  );
                  return dashboardChartData.map((d) => {
                    const revPct = (d.revenue / maxVal) * 100;
                    const profPct = Math.max(0, (d.profit / maxVal) * 100);
                    const hasData = d.revenue > 0 || d.cost > 0;
                    return (
                      <div
                        key={d.day}
                        className="flex-1 flex flex-col justify-end items-center group relative h-full"
                      >
                        <div className="absolute bottom-full mb-2 bg-slate-800 text-white text-xs p-3 rounded-lg hidden group-hover:block z-10 whitespace-nowrap shadow-xl">
                          <div className="font-bold border-b border-slate-600 pb-1 mb-1">
                            Ngày {d.day}/{currentMonth.split("-")[1]}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-indigo-300">Doanh thu:</span>{" "}
                            <span>{formatVND(d.revenue)}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-rose-300">Chi phí gấu:</span>{" "}
                            <span>-{formatVND(d.cost)}</span>
                          </div>
                          <div className="flex justify-between gap-4 font-bold border-t border-slate-600 pt-1 mt-1">
                            <span className="text-emerald-400">Lãi gộp:</span>{" "}
                            <span
                              className={
                                d.profit >= 0
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                              }
                            >
                              {formatVND(d.profit)}
                            </span>
                          </div>
                        </div>

                        <div className="w-full flex justify-center gap-[1px] md:gap-1 items-end h-full relative cursor-pointer">
                          <div
                            className="w-1/2 bg-indigo-500 rounded-t-sm transition-all duration-500 hover:bg-indigo-400"
                            style={{ height: `${revPct}%` }}
                          ></div>
                          <div
                            className="w-1/2 bg-emerald-500 rounded-t-sm transition-all duration-500 hover:bg-emerald-400"
                            style={{ height: `${profPct}%` }}
                          ></div>
                          {!hasData && (
                            <div className="absolute bottom-0 w-full h-2 bg-slate-50 rounded-t-sm group-hover:bg-slate-200 transition-colors"></div>
                          )}
                        </div>
                        <div
                          className={`text-[10px] md:text-xs mt-2 ${
                            hasData
                              ? "text-slate-600 font-bold"
                              : "text-slate-300"
                          }`}
                        >
                          {d.day}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
            <div className="flex justify-center gap-6 mt-6 text-sm text-slate-600 font-medium">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-indigo-500 rounded-sm"></div> Doanh
                thu
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-emerald-500 rounded-sm"></div> Lãi
                gộp
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex justify-between items-end mb-6">
        <h2 className="text-xl font-bold text-slate-800">
          Danh sách Điểm đặt máy
        </h2>
        {!showAddMachineForm && (
          <button
            onClick={() => setShowAddMachineForm(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
          >
            <Plus size={20} /> Thêm máy
          </button>
        )}
      </div>

      {showAddMachineForm && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-6 animate-in fade-in slide-in-from-top-4">
          <h3 className="text-md font-bold mb-4">Tạo máy mới</h3>
          <form
            onSubmit={handleAddMachine}
            className="flex gap-4 items-end max-w-lg"
          >
            <div className="flex-1">
              <input
                required
                type="text"
                placeholder="Tên / Vị trí máy..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                value={newMachineName}
                onChange={(e) => setNewMachineName(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium h-[42px]"
            >
              Thêm
            </button>
            <button
              type="button"
              onClick={() => setShowAddMachineForm(false)}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium h-[42px]"
            >
              Hủy
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {machines.map((m) => {
          const totalProfit =
            (m.revenue || 0) - (m.prizeCost || 0) - (m.rent || 0);
          return (
            <div
              key={m.id}
              onClick={() => setSelectedMachine(m)}
              className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all flex flex-col items-center justify-center text-center group relative min-h-[120px]"
            >
              <button
                className="absolute top-2 right-2 text-slate-300 hover:text-rose-500 hidden group-hover:block p-1"
                onClick={(e) => handleDeleteMachine(e, m.id)}
                title="Xóa máy"
              >
                <Trash2 size={16} />
              </button>
              <h3 className="font-bold text-slate-800 text-lg mb-2">
                {m.machineCode}
              </h3>
              <div className="flex flex-col w-full text-sm space-y-1 mt-1 bg-slate-50 p-2 rounded-lg">
                <div className="flex justify-between items-center w-full">
                  <span className="text-slate-500 text-xs">Doanh thu:</span>
                  <span className="font-bold text-indigo-600">
                    {formatVND(m.revenue || 0)}
                  </span>
                </div>
                <div className="flex justify-between items-center w-full border-t border-slate-200 pt-1 mt-1">
                  <span className="text-slate-500 text-xs">Lãi tổng:</span>
                  <span
                    className={`font-bold ${
                      totalProfit >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {totalProfit >= 0 ? "+" : ""}
                    {formatVND(totalProfit)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        {machines.length === 0 && !showAddMachineForm && (
          <div className="col-span-full p-8 text-center text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
            Chưa có máy nào. Hãy nhấn "Thêm máy" để bắt đầu!
          </div>
        )}
      </div>
    </>
  );

  const renderMachineDetail = () => {
    const [yearStr, monthStr] = currentMonth.split("-");
    const year = parseInt(yearStr);
    const month = parseInt(monthStr);
    const daysInMonth = new Date(year, month, 0).getDate();

    const daysArray = [
      `${year}-${String(month).padStart(2, "0")}-00`,
      ...Array.from(
        { length: daysInMonth },
        (_, i) =>
          `${year}-${String(month).padStart(2, "0")}-${String(i + 1).padStart(
            2,
            "0"
          )}`
      ),
    ];

    const unitCost =
      inventoryItems.find((i) => i.itemCode === selectedMachine.itemCode)
        ?.latestCostPrice || 0;
    let rollingPrevIn = 0,
      rollingPrevOut = 0,
      monthlyTotalRevenue = 0,
      monthlyTotalPrizeCost = 0;

    machineLogs
      .filter((l) => l.date < `${currentMonth}-00`)
      .forEach((log) => {
        if (log.inEnd !== undefined && log.inEnd !== "")
          rollingPrevIn = Number(log.inEnd);
        if (log.outEnd !== undefined && log.outEnd !== "")
          rollingPrevOut = Number(log.outEnd);
      });

    const tableRows = daysArray.map((dateStr) => {
      const isInitial = dateStr.endsWith("-00");
      const dbLog = machineLogs.find((l) => l.date === dateStr) || {};
      const currentEdit = editValues[dateStr] || {};

      const rawIn =
        currentEdit.inEnd !== undefined ? currentEdit.inEnd : dbLog.inEnd ?? "";
      const rawOut =
        currentEdit.outEnd !== undefined
          ? currentEdit.outEnd
          : dbLog.outEnd ?? "";
      const hasIn = rawIn !== undefined && rawIn !== null && rawIn !== "";
      const hasOut = rawOut !== undefined && rawOut !== null && rawOut !== "";
      const currentIn = hasIn ? Number(rawIn) : rollingPrevIn;
      const currentOut = hasOut ? Number(rawOut) : rollingPrevOut;

      let rowRevenue = 0,
        rowGrossProfit = 0,
        inDiff = 0,
        outDiff = 0,
        prizeCost = 0;

      if (!isInitial) {
        if (hasIn) {
          inDiff = Math.max(0, currentIn - rollingPrevIn);
          rowRevenue = inDiff * 5000;
          monthlyTotalRevenue += rowRevenue;
        }
        if (hasOut) {
          outDiff = Math.max(0, currentOut - rollingPrevOut);
          prizeCost = outDiff * unitCost;
          monthlyTotalPrizeCost += prizeCost;
        }
        rowGrossProfit = rowRevenue - prizeCost;
      }

      if (hasIn) rollingPrevIn = currentIn;
      if (hasOut) rollingPrevOut = currentOut;

      return {
        dateStr,
        isInitial,
        dayLabel: isInitial ? "Đầu kỳ" : dateStr.split("-")[2],
        rawIn,
        rawOut,
        hasOut,
        hasIn,
        inDiff,
        outDiff,
        rowRevenue,
        prizeCost,
        rowGrossProfit,
      };
    });

    const monthlyNetProfit =
      monthlyTotalRevenue - monthlyTotalPrizeCost - (Number(machineRent) || 0);

    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedMachine(null)}
              className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors text-slate-600"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h2 className="text-xl font-bold text-indigo-700">
                {selectedMachine.machineCode}
              </h2>
              <p className="text-sm text-slate-500">Nhập thông số hàng ngày</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <div className="flex items-center gap-2 border border-slate-300 bg-white rounded-lg px-3 py-1.5 shadow-sm">
              <DollarSign className="text-slate-400" size={18} />
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 font-semibold leading-none mb-0.5">
                  Phí mặt bằng
                </span>
                <input
                  type="number"
                  placeholder="Nhập số tiền..."
                  value={machineRent}
                  onChange={(e) => setMachineRent(e.target.value)}
                  onBlur={handleSaveMachineRent}
                  className="text-sm focus:outline-none bg-transparent text-slate-800 font-semibold w-[90px]"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 bg-white border border-indigo-200 rounded-lg px-3 py-2 shadow-sm">
              <Package className="text-indigo-500" size={18} />
              <select
                value={selectedMachine.itemCode || ""}
                onChange={handleMachineItemChange}
                className="text-sm focus:outline-none bg-transparent text-indigo-900 font-semibold min-w-[130px]"
              >
                <option value="">-- Chọn mã hàng --</option>
                {inventoryItems.map((item) => (
                  <option key={item.id} value={item.itemCode}>
                    {item.itemName} ({formatVND(item.latestCostPrice)})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 border border-slate-300 bg-white rounded-lg px-3 py-2 shadow-sm">
              <CalendarDays className="text-slate-400" size={18} />
              <input
                type="month"
                value={currentMonth}
                onChange={(e) => setCurrentMonth(e.target.value)}
                className="text-sm focus:outline-none bg-transparent text-slate-700 font-medium cursor-pointer"
              />
            </div>
            <div
              className={`px-4 py-2 rounded-lg border shadow-sm flex items-center gap-2 ${
                monthlyNetProfit >= 0
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-rose-50 border-rose-200"
              }`}
            >
              <span
                className={`text-sm font-semibold ${
                  monthlyNetProfit >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                Lãi tháng:
              </span>
              <span
                className={`font-bold text-lg ${
                  monthlyNetProfit >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {formatVND(monthlyNetProfit)}
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-200 text-slate-600 text-sm">
                <th className="p-3 font-medium w-24">Ngày</th>
                <th className="p-3 font-medium">Chỉ số IN</th>
                <th className="p-3 font-medium">Chỉ số OUT</th>
                <th className="p-3 font-medium w-1/4">Chi phí Quà (Tự động)</th>
                <th className="p-3 font-medium text-right w-1/4">
                  Doanh thu / Lãi gộp
                </th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr
                  key={row.dateStr}
                  className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                    row.isInitial ? "bg-indigo-50/40" : ""
                  }`}
                >
                  <td className="p-3 font-semibold text-slate-700 bg-slate-50/50">
                    {row.isInitial
                      ? row.dayLabel
                      : `${row.dayLabel}/${currentMonth.split("-")[1]}`}
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      placeholder="Số IN"
                      value={row.rawIn}
                      onChange={(e) =>
                        handleEditChange(row.dateStr, "inEnd", e.target.value)
                      }
                      onBlur={() => handleSaveDailyLog(row.dateStr)}
                      className="w-full max-w-[100px] border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      placeholder="Số OUT"
                      value={row.rawOut}
                      onChange={(e) =>
                        handleEditChange(row.dateStr, "outEnd", e.target.value)
                      }
                      onBlur={() => handleSaveDailyLog(row.dateStr)}
                      className="w-full max-w-[100px] border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-rose-500 bg-white"
                    />
                  </td>
                  <td className="p-3 text-slate-600 font-medium">
                    {row.isInitial ? (
                      <div className="flex flex-col text-rose-700">
                        <span className="text-xs uppercase font-bold opacity-80 mb-0.5">
                          Tổng chi phí tháng
                        </span>
                        <span className="text-base font-bold">
                          {formatVND(monthlyTotalPrizeCost)}
                        </span>
                      </div>
                    ) : row.hasOut && row.outDiff > 0 ? (
                      <div className="flex flex-col">
                        <span className="text-rose-600">
                          {formatVND(row.prizeCost)}
                        </span>
                        <span className="text-xs text-slate-400">
                          ({row.outDiff} con x {formatVND(unitCost)})
                        </span>
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {row.isInitial ? (
                      <div className="flex flex-col items-end text-indigo-700">
                        <span className="text-xs uppercase font-bold opacity-80 mb-0.5">
                          Tổng doanh thu tháng
                        </span>
                        <span className="text-base font-bold">
                          {formatVND(monthlyTotalRevenue)}
                        </span>
                      </div>
                    ) : row.hasIn || row.hasOut ? (
                      <div className="flex flex-col items-end">
                        <span className="text-emerald-600 font-medium text-sm">
                          +{formatVND(row.rowRevenue)}{" "}
                          <span className="text-xs text-slate-400">
                            ({row.inDiff} xèng)
                          </span>
                        </span>
                        <span
                          className={`text-xs font-semibold mt-0.5 ${
                            row.rowGrossProfit >= 0
                              ? "text-emerald-500"
                              : "text-rose-500"
                          }`}
                        >
                          Lãi gộp: {formatVND(row.rowGrossProfit)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-300 text-sm">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // RENDER KHO HÀNG (INVENTORY)
  const renderInventoryList = () => {
    const currentMonthLogs = inventoryLogs.filter((log) =>
      log.importDate.startsWith(currentMonth)
    );
    const totalMonthCost = currentMonthLogs.reduce(
      (sum, item) => sum + item.quantity * item.costPrice,
      0
    );
    const totalMonthItems = currentMonthLogs.reduce(
      (sum, item) => sum + Number(item.quantity),
      0
    );

    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex justify-between items-end mb-6">
          <h2 className="text-xl font-bold text-slate-800">Danh Mục Mã Hàng</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border border-slate-300 bg-white rounded-lg px-3 py-2 shadow-sm">
              <CalendarDays className="text-slate-400" size={18} />
              <input
                type="month"
                value={currentMonth}
                onChange={(e) => setCurrentMonth(e.target.value)}
                className="text-sm focus:outline-none bg-transparent text-slate-700 font-medium cursor-pointer"
              />
            </div>
            {!showAddInventoryForm && (
              <button
                onClick={() => setShowAddInventoryForm(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors h-[42px]"
              >
                <Plus size={20} /> Thêm Mã
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <div className="bg-indigo-50 px-4 py-3 rounded-xl border border-indigo-100 shadow-sm flex-1 md:flex-none">
            <span className="text-sm text-indigo-600 font-bold uppercase tracking-wider">
              Tổng nhập tháng này
            </span>
            <div className="font-bold text-indigo-900 text-2xl mt-1">
              {totalMonthItems} <span className="text-lg">con</span>
            </div>
          </div>
          <div className="bg-rose-50 px-4 py-3 rounded-xl border border-rose-100 shadow-sm flex-1 md:flex-none">
            <span className="text-sm text-rose-600 font-bold uppercase tracking-wider">
              Vốn xuất tháng này
            </span>
            <div className="font-bold text-rose-900 text-2xl mt-1">
              {formatVND(totalMonthCost)}
            </div>
          </div>
        </div>

        {showAddInventoryForm && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-6 animate-in fade-in slide-in-from-top-4">
            <h3 className="text-md font-bold mb-4">Tạo mã hàng mới</h3>
            <form
              onSubmit={handleAddInventoryItem}
              className="flex gap-4 items-end max-w-2xl"
            >
              <div className="w-1/3">
                <input
                  required
                  type="text"
                  placeholder="Mã hàng (VD: G01)"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                  value={newInventoryItem.itemCode}
                  onChange={(e) =>
                    setNewInventoryItem({
                      ...newInventoryItem,
                      itemCode: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex-1">
                <input
                  required
                  type="text"
                  placeholder="Tên mô tả (VD: Gấu dâu tây 20cm)"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                  value={newInventoryItem.itemName}
                  onChange={(e) =>
                    setNewInventoryItem({
                      ...newInventoryItem,
                      itemName: e.target.value,
                    })
                  }
                />
              </div>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium h-[42px]"
              >
                Thêm
              </button>
              <button
                type="button"
                onClick={() => setShowAddInventoryForm(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium h-[42px]"
              >
                Hủy
              </button>
            </form>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {inventoryItems.map((item) => {
            const itemMonthLogs = currentMonthLogs.filter(
              (l) => l.itemId === item.id
            );
            const monthQty = itemMonthLogs.reduce(
              (acc, l) => acc + l.quantity,
              0
            );
            const monthCost = itemMonthLogs.reduce(
              (acc, l) => acc + l.quantity * l.costPrice,
              0
            );

            return (
              <div
                key={item.id}
                onClick={() => setSelectedInventoryItem(item)}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 cursor-pointer hover:border-indigo-500 hover:shadow-md transition-all flex flex-col items-center justify-center text-center group relative min-h-[140px]"
              >
                <button
                  className="absolute top-2 right-2 text-slate-300 hover:text-rose-500 hidden group-hover:block p-1"
                  onClick={(e) => handleDeleteInventoryItem(e, item.id)}
                  title="Xóa mã hàng"
                >
                  <Trash2 size={16} />
                </button>
                <div className="bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded text-xs mb-2">
                  {item.itemCode}
                </div>
                <h3 className="font-bold text-slate-800 text-sm mb-3 line-clamp-2">
                  {item.itemName}
                </h3>
                <div className="flex flex-col w-full text-sm space-y-1 mt-auto bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <div className="flex justify-between items-center w-full">
                    <span className="text-slate-500 text-[11px]">
                      Tháng này:
                    </span>
                    <span className="font-bold text-emerald-600 text-xs">
                      +{monthQty} con
                    </span>
                  </div>
                  <div className="flex justify-between items-center w-full border-t border-slate-200 pt-1 mt-1">
                    <span className="text-slate-500 text-[11px]">
                      Tổng vốn:
                    </span>
                    <span className="font-bold text-rose-600 text-xs">
                      {formatVND(monthCost)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          {inventoryItems.length === 0 && !showAddInventoryForm && (
            <div className="col-span-full p-8 text-center text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
              Chưa có mã hàng nào. Hãy tạo mã hàng mới để bắt đầu nhập kho!
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderInventoryDetail = () => {
    const itemLogs = inventoryLogs.filter(
      (log) =>
        log.itemId === selectedInventoryItem.id &&
        log.importDate.startsWith(currentMonth)
    );

    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 justify-between items-center bg-slate-50">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedInventoryItem(null)}
              className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors text-slate-600"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-indigo-700">
                  {selectedInventoryItem.itemName}
                </h2>
                <span className="bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded text-xs">
                  {selectedInventoryItem.itemCode}
                </span>
              </div>
              <p className="text-sm text-slate-500">
                Chi tiết lịch sử nhập hàng
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 border border-slate-300 bg-white rounded-lg px-3 py-2 shadow-sm">
            <CalendarDays className="text-slate-400" size={18} />
            <input
              type="month"
              value={currentMonth}
              onChange={(e) => setCurrentMonth(e.target.value)}
              className="text-sm focus:outline-none bg-transparent text-slate-700 font-medium cursor-pointer"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-200 text-slate-600 text-sm">
                <th className="p-4 font-medium">Ngày nhập</th>
                <th className="p-4 font-medium">Số lượng</th>
                <th className="p-4 font-medium">Giá vốn / con</th>
                <th className="p-4 font-medium text-right">Tổng tiền hàng</th>
                <th className="p-4 font-medium text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b-2 border-indigo-100 bg-indigo-50/40">
                <td className="p-3">
                  <input
                    type="date"
                    value={newImportLog.importDate}
                    onChange={(e) =>
                      setNewImportLog({
                        ...newImportLog,
                        importDate: e.target.value,
                      })
                    }
                    className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </td>
                <td className="p-3">
                  <input
                    type="number"
                    placeholder="Nhập số lượng..."
                    value={newImportLog.quantity}
                    onChange={(e) =>
                      setNewImportLog({
                        ...newImportLog,
                        quantity: e.target.value,
                      })
                    }
                    className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </td>
                <td className="p-3">
                  <input
                    type="number"
                    placeholder="Giá nhập 1 con..."
                    value={newImportLog.costPrice}
                    onChange={(e) =>
                      setNewImportLog({
                        ...newImportLog,
                        costPrice: e.target.value,
                      })
                    }
                    className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                  />
                </td>
                <td className="p-3 text-right font-bold text-rose-600">
                  {formatVND(
                    (Number(newImportLog.quantity) || 0) *
                      (Number(newImportLog.costPrice) || 0)
                  )}
                </td>
                <td className="p-3 text-center">
                  <button
                    onClick={handleAddImportLog}
                    className="text-white bg-indigo-600 hover:bg-indigo-700 transition-colors px-4 py-1.5 rounded-lg text-sm font-medium w-full flex justify-center items-center gap-1"
                  >
                    <Plus size={16} /> Thêm
                  </button>
                </td>
              </tr>

              {itemLogs.map((log) => (
                <tr
                  key={log.id}
                  className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                >
                  <td className="p-4 font-semibold text-slate-700">
                    {new Date(log.importDate).toLocaleDateString("vi-VN")}
                  </td>
                  <td className="p-4 font-bold text-emerald-600">
                    +{log.quantity} con
                  </td>
                  <td className="p-4 text-slate-600 font-medium">
                    {formatVND(log.costPrice)}
                  </td>
                  <td className="p-4 text-right font-bold text-rose-600">
                    {formatVND(log.quantity * log.costPrice)}
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleDeleteImportLog(log.id)}
                      className="text-slate-400 hover:text-rose-600 transition-colors p-2 rounded-lg hover:bg-rose-50"
                      title="Xóa"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}

              {itemLogs.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-slate-500">
                    Chưa có lịch sử nhập hàng trong tháng này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // RENDER TAB LỊCH SỬ TỔNG HỢP
  const renderHistory = () => (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex justify-between items-end mb-6">
        <h2 className="text-xl font-bold text-slate-800">
          Báo Cáo Lịch Sử Tháng
        </h2>
        <div className="flex items-center gap-2 border border-slate-300 bg-white rounded-lg px-3 py-2 shadow-sm">
          <CalendarDays className="text-slate-400" size={18} />
          <input
            type="month"
            value={historyMonth}
            onChange={(e) => setHistoryMonth(e.target.value)}
            className="text-sm focus:outline-none bg-transparent text-slate-700 font-medium cursor-pointer"
          />
        </div>
      </div>

      {isLoadingHistory ? (
        <div className="p-12 text-center text-slate-500 font-medium">
          Đang tải và tính toán dữ liệu lịch sử...
        </div>
      ) : historyData.stats ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6">
            <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-emerald-100 p-1.5 rounded-md text-emerald-600">
                  <DollarSign size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-slate-500 uppercase whitespace-nowrap">
                  Tổng Doanh Thu
                </span>
              </div>
              <h3 className="text-sm md:text-xl font-bold text-slate-800 truncate">
                {formatVND(historyData.stats.totalRev)}
              </h3>
            </div>
            <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-rose-100 p-1.5 rounded-md text-rose-600">
                  <Package size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-slate-500 uppercase whitespace-nowrap">
                  Tổng Chi Phí
                </span>
              </div>
              <h3 className="text-sm md:text-xl font-bold text-slate-800 truncate">
                {formatVND(historyData.stats.totalCost)}
              </h3>
            </div>
            <div className="bg-indigo-600 p-3 md:p-4 rounded-xl shadow-md text-white flex flex-col justify-center col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-white/20 p-1.5 rounded-md text-white">
                  <TrendingUp size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-indigo-100 uppercase whitespace-nowrap">
                  Lợi Nhuận Ròng
                </span>
              </div>
              <h3 className="text-sm md:text-xl font-bold truncate">
                {formatVND(historyData.stats.totalProfit)}
              </h3>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm">
                    <th className="p-4 font-medium">Mã Máy / Vị trí</th>
                    <th className="p-4 font-medium text-right">Doanh thu</th>
                    <th className="p-4 font-medium text-right">Chi phí Quà</th>
                    <th className="p-4 font-medium text-right">Phí Mặt bằng</th>
                    <th className="p-4 font-medium text-right">Lợi Nhuận</th>
                  </tr>
                </thead>
                <tbody>
                  {historyData.machines.map((m) => (
                    <tr
                      key={m.id}
                      className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-4 font-bold text-slate-800">
                        {m.machineCode}
                      </td>
                      <td className="p-4 text-right text-emerald-600 font-medium">
                        +{formatVND(m.monthRev)}
                      </td>
                      <td className="p-4 text-right text-rose-600">
                        -{formatVND(m.monthPrize)}
                      </td>
                      <td className="p-4 text-right text-rose-600">
                        -{formatVND(m.monthRent)}
                      </td>
                      <td className="p-4 text-right">
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-bold ${
                            m.monthProfit >= 0
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {m.monthProfit >= 0 ? "+" : ""}
                          {formatVND(m.monthProfit)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {historyData.machines.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="p-8 text-center text-slate-500"
                      >
                        Không có dữ liệu máy nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              <Package className="text-indigo-600" /> HT ClawMachine
            </h1>
            <p className="text-slate-500 mt-1">
              Hệ thống quản lý doanh thu máy gắp thú
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleGenerateMockData}
              disabled={isGeneratingMock}
              className="hidden md:block text-sm bg-indigo-100 hover:bg-indigo-200 text-indigo-700 px-3 py-1.5 rounded-lg font-medium transition-colors"
            >
              {isGeneratingMock ? "Đang tạo..." : "✨ Tạo dữ liệu mẫu"}
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="flex flex-col items-end hidden md:flex">
                <span className="text-xs font-bold text-slate-600">
                  {user?.displayName || "Tài khoản Quản lý"}
                </span>
                <span className="text-[10px] text-slate-400">
                  {user?.email}
                </span>
              </div>
              <img
                src={
                  user?.photoURL ||
                  `https://ui-avatars.com/api/?name=${user?.email}&background=random`
                }
                alt="avatar"
                className="w-9 h-9 rounded-full border border-slate-200"
              />
              <button
                onClick={handleLogout}
                className="text-slate-400 hover:text-rose-500 p-2"
                title="Đăng xuất"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </header>

        <div className="flex border-b border-slate-200 mb-4 gap-6 overflow-x-auto">
          <button
            onClick={() => {
              setActiveTab("machines");
              setSelectedMachine(null);
              setSelectedInventoryItem(null);
            }}
            className={`pb-3 font-semibold text-sm md:text-lg flex items-center gap-2 transition-colors relative whitespace-nowrap ${
              activeTab === "machines"
                ? "text-indigo-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Activity size={18} className="md:w-5 md:h-5" /> Quản lý Máy
            {activeTab === "machines" && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600"></div>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab("inventory");
              setSelectedMachine(null);
              setSelectedInventoryItem(null);
            }}
            className={`pb-3 font-semibold text-sm md:text-lg flex items-center gap-2 transition-colors relative whitespace-nowrap ${
              activeTab === "inventory"
                ? "text-indigo-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Archive size={18} className="md:w-5 md:h-5" /> Sổ Nhập Hàng
            {activeTab === "inventory" && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600"></div>
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab("history");
              setSelectedMachine(null);
              setSelectedInventoryItem(null);
            }}
            className={`pb-3 font-semibold text-sm md:text-lg flex items-center gap-2 transition-colors relative whitespace-nowrap ${
              activeTab === "history"
                ? "text-indigo-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <History size={18} className="md:w-5 md:h-5" /> Lịch sử
            {activeTab === "history" && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600"></div>
            )}
          </button>
        </div>

        {activeTab === "machines" && !selectedMachine && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
            <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-indigo-100 p-1.5 rounded-md text-indigo-600">
                  <Activity size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-slate-500 uppercase whitespace-nowrap">
                  Tổng máy
                </span>
              </div>
              <h3 className="text-base md:text-xl font-bold text-slate-800 truncate">
                {stats.count}
              </h3>
            </div>
            <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-emerald-100 p-1.5 rounded-md text-emerald-600">
                  <DollarSign size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-slate-500 uppercase whitespace-nowrap">
                  Tổng Thu
                </span>
              </div>
              <h3 className="text-base md:text-xl font-bold text-slate-800 truncate">
                {formatVND(stats.totalRevenue)}
              </h3>
            </div>
            <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-rose-100 p-1.5 rounded-md text-rose-600">
                  <Package size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-slate-500 uppercase whitespace-nowrap">
                  Tổng Chi
                </span>
              </div>
              <h3 className="text-base md:text-xl font-bold text-slate-800 truncate">
                {formatVND(stats.totalCost)}
              </h3>
            </div>
            <div className="bg-indigo-600 p-3 md:p-4 rounded-xl shadow-md text-white flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1 md:mb-2">
                <div className="bg-white/20 p-1.5 rounded-md text-white">
                  <TrendingUp size={16} />
                </div>
                <span className="text-[10px] md:text-xs font-bold text-indigo-100 uppercase whitespace-nowrap">
                  Lợi Nhuận
                </span>
              </div>
              <h3 className="text-base md:text-xl font-bold truncate">
                {formatVND(stats.totalProfit)}
              </h3>
            </div>
          </div>
        )}

        {activeTab === "history"
          ? renderHistory()
          : activeTab === "inventory"
          ? selectedInventoryItem
            ? renderInventoryDetail()
            : renderInventoryList()
          : selectedMachine
          ? renderMachineDetail()
          : renderMachineList()}
      </div>
    </div>
  );
}
