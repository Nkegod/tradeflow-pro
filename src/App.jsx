import { useEffect, useMemo, useState } from "react";
import logo from "./assets/Bsc-gold.png";

/* =========================================================
   1. APP CONSTANTS
========================================================= */
const STORAGE_KEYS = {
  inventory: "tradeflow_pro_inventory",
  sales: "tradeflow_pro_sales",
  expenses: "tradeflow_pro_expenses",
  debtors: "tradeflow_pro_debtors",
};

const CATEGORIES = ["Clothes", "Underwear", "Household", "Other"];

const TAB_CONFIG = [
  { key: "dashboard", label: "Home", icon: "🏠" },
  { key: "inventory", label: "Stock", icon: "📦" },
  { key: "sales", label: "Sales", icon: "💰" },
  { key: "expenses", label: "Costs", icon: "🧾" },
  { key: "debtors", label: "Debtors", icon: "👥" },
  { key: "settings", label: "Settings", icon: "⚙️" },
];

const LOW_STOCK_THRESHOLD = 5;

/* =========================================================
   2. HELPER FUNCTIONS
========================================================= */
const formatNaira = (value) => `₦${Number(value || 0).toLocaleString()}`;

const loadFromStorage = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
};

/* =========================================================
   3. MAIN APP COMPONENT
========================================================= */
export default function App() {
  /* =======================================================
     3A. CORE APP STATE
  ======================================================= */
  const [inventory, setInventory] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [debtors, setDebtors] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");

  const [message, setMessage] = useState(null);
  const [messageVisible, setMessageVisible] = useState(false);

  /* =======================================================
     3B. STOCK FORM STATE
  ======================================================= */
  const [stockMode, setStockMode] = useState("counted");
  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("Clothes");
  const [itemQuantity, setItemQuantity] = useState("");
  const [itemTotalCost, setItemTotalCost] = useState("");
  const [itemUnitCost, setItemUnitCost] = useState("");
  const [itemSellingPrice, setItemSellingPrice] = useState("");
  const [itemBailCount, setItemBailCount] = useState("1");

  /* =======================================================
     3C. SALES FORM STATE
  ======================================================= */
  const [saleItem, setSaleItem] = useState("");
  const [saleQuantity, setSaleQuantity] = useState("1");
  const [salePrice, setSalePrice] = useState("");

  /* =======================================================
     3D. EXPENSE FORM STATE
  ======================================================= */
  const [expenseName, setExpenseName] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");

  /* =======================================================
     3E. DEBTOR FORM STATE
  ======================================================= */
  const [debtorName, setDebtorName] = useState("");
  const [debtorContact, setDebtorContact] = useState("");
  const [debtorProduct, setDebtorProduct] = useState("");
  const [debtorTotalPrice, setDebtorTotalPrice] = useState("");
  const [debtorAmountPaid, setDebtorAmountPaid] = useState("");
  const [debtorFilter, setDebtorFilter] = useState("owing");
  const [debtorSearch, setDebtorSearch] = useState("");
  const [editingDebtorId, setEditingDebtorId] = useState(null);
  const [partPaymentDebtorId, setPartPaymentDebtorId] = useState(null);
  const [partPaymentAmount, setPartPaymentAmount] = useState("");

  /* =======================================================
     3F. FILTER / EDIT / SEARCH STATE
  ======================================================= */
  const [salesFilter, setSalesFilter] = useState("today");
  const [salesDatePick, setSalesDatePick] = useState("");
  const [expensesFilter, setExpensesFilter] = useState("today");
  const [expensesDatePick, setExpensesDatePick] = useState("");
  const [dashboardSummaryFilter, setDashboardSummaryFilter] = useState("today");
  const [dashboardDatePick, setDashboardDatePick] = useState("");
  const [inventorySearch, setInventorySearch] = useState("");

  const [editingItemId, setEditingItemId] = useState(null);
  const [isEditingStock, setIsEditingStock] = useState(false);

  /* =======================================================
     3G. PIN STATE
  ======================================================= */
  const [pin, setPin] = useState(
    () => localStorage.getItem("tradeflow_pro_pin") || "",
  );
  const [pinInput, setPinInput] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(
    () => !localStorage.getItem("tradeflow_pro_pin"),
  );
  const [isSettingPin, setIsSettingPin] = useState(false);
  const [hasChosenSecurityMode, setHasChosenSecurityMode] = useState(
    () => localStorage.getItem("tradeflow_pro_security_mode") !== null,
  );

  /* =======================================================
     4. UI FEEDBACK HELPERS
  ======================================================= */
  const showMessage = (text, type = "info") => {
    setMessage({ text, type });
    setMessageVisible(false);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setMessageVisible(true)),
    );
    setTimeout(() => setMessageVisible(false), 2000);
    setTimeout(() => setMessage(null), 2400);
  };

  /* =======================================================
     5. EDIT STOCK HELPERS
  ======================================================= */
  const startEditInventory = (item) => {
    setIsEditingStock(true);
    setEditingItemId(item.id);
    setItemName(item.name || "");
    setItemCategory(item.category || "Clothes");
    setStockMode(item.mode || "counted");
    setItemQuantity(item.mode === "counted" ? String(item.quantity || "") : "");
    setItemTotalCost(String(item.totalCost || ""));
    setItemUnitCost(item.mode === "counted" ? String(item.unitCost || "") : "");
    setItemSellingPrice(String(item.sellingPricePerUnit || ""));
    setItemBailCount(item.mode === "bail" ? String(item.bailCount || 1) : "1");
    setActiveTab("dashboard");
    showMessage("Editing product...", "info");
  };

  const resetStockForm = () => {
    setEditingItemId(null);
    setIsEditingStock(false);
    setItemName("");
    setItemCategory("Clothes");
    setStockMode("counted");
    setItemQuantity("");
    setItemTotalCost("");
    setItemUnitCost("");
    setItemSellingPrice("");
    setItemBailCount("1");
  };

  /* =======================================================
     6. LOAD / SAVE EFFECTS
  ======================================================= */
  useEffect(() => {
    setInventory(loadFromStorage(STORAGE_KEYS.inventory));
    setSales(loadFromStorage(STORAGE_KEYS.sales));
    setExpenses(loadFromStorage(STORAGE_KEYS.expenses));
    setDebtors(loadFromStorage(STORAGE_KEYS.debtors));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
    localStorage.setItem(STORAGE_KEYS.debtors, JSON.stringify(debtors));
  }, [inventory, sales, expenses, debtors, loaded]);

  /* =======================================================
     7. COMPUTED VALUES / ANALYTICS
  ======================================================= */
  const totalSales = useMemo(
    () => sales.reduce((sum, s) => sum + Number(s.totalSellingPrice || 0), 0),
    [sales],
  );

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [expenses],
  );

  const totalProfit = useMemo(
    () => sales.reduce((sum, s) => sum + Number(s.profit || 0), 0),
    [sales],
  );

  const netProfit = totalProfit - totalExpenses;

  const countedItems = useMemo(
    () => inventory.filter((item) => item.mode === "counted"),
    [inventory],
  );

  const bailItems = useMemo(
    () => inventory.filter((item) => item.mode === "bail"),
    [inventory],
  );

  const totalStockUnits = useMemo(
    () =>
      countedItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [countedItems],
  );

  const totalRecoveryBalance = useMemo(
    () =>
      bailItems.reduce(
        (sum, item) => sum + Number(item.recoveryBalance || 0),
        0,
      ),
    [bailItems],
  );

  const todayString = new Date().toLocaleDateString();

  const yesterdayString = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toLocaleDateString();
  }, []);

  const toLocale = (isoDate) => {
    if (!isoDate) return "";
    const [y, m, d] = isoDate.split("-");
    return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString();
  };

  const filteredSales = useMemo(() => {
    if (salesFilter === "all") return sales;
    if (salesFilter === "yesterday")
      return sales.filter((s) => s.date === yesterdayString);
    if (salesFilter === "pick")
      return sales.filter((s) => s.date === toLocale(salesDatePick));
    return sales.filter((s) => s.date === todayString);
  }, [sales, salesFilter, salesDatePick, todayString, yesterdayString]);

  const filteredExpenses = useMemo(() => {
    if (expensesFilter === "all") return expenses;
    if (expensesFilter === "yesterday")
      return expenses.filter((e) => e.date === yesterdayString);
    if (expensesFilter === "pick")
      return expenses.filter((e) => e.date === toLocale(expensesDatePick));
    return expenses.filter((e) => e.date === todayString);
  }, [
    expenses,
    expensesFilter,
    expensesDatePick,
    todayString,
    yesterdayString,
  ]);

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const dashboardFilteredSales = useMemo(() => {
    if (dashboardSummaryFilter === "yesterday")
      return sales.filter((s) => s.date === yesterdayString);
    if (dashboardSummaryFilter === "this_month") {
      return sales.filter((s) => {
        const d = new Date(s.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      });
    }
    if (dashboardSummaryFilter === "pick")
      return sales.filter((s) => s.date === toLocale(dashboardDatePick));
    return sales.filter((s) => s.date === todayString);
  }, [
    sales,
    dashboardSummaryFilter,
    dashboardDatePick,
    todayString,
    yesterdayString,
    currentMonth,
    currentYear,
  ]);

  const salesSummaryByProduct = useMemo(() => {
    const summary = {};
    filteredSales.forEach((sale) => {
      if (!summary[sale.name]) {
        summary[sale.name] = { name: sale.name, quantity: 0, amount: 0 };
      }
      summary[sale.name].quantity += Number(sale.quantitySold || 0);
      summary[sale.name].amount += Number(sale.totalSellingPrice || 0);
    });
    return Object.values(summary);
  }, [filteredSales]);

  const dashboardSalesSummary = useMemo(() => {
    const summary = {};
    dashboardFilteredSales.forEach((sale) => {
      if (!summary[sale.name]) {
        summary[sale.name] = { name: sale.name, quantity: 0, amount: 0 };
      }
      summary[sale.name].quantity += Number(sale.quantitySold || 0);
      summary[sale.name].amount += Number(sale.totalSellingPrice || 0);
    });
    return Object.values(summary);
  }, [dashboardFilteredSales]);

  const filteredInventory = useMemo(() => {
    if (!inventorySearch.trim()) return inventory;
    const q = inventorySearch.toLowerCase();
    return inventory.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [inventory, inventorySearch]);

  const countedProductsCount = useMemo(
    () => countedItems.length,
    [countedItems],
  );

  const activeBailsCount = useMemo(
    () => bailItems.filter((item) => item.status !== "Recovered").length,
    [bailItems],
  );

  const totalBailRecovered = useMemo(
    () =>
      bailItems.reduce(
        (sum, item) => sum + Number(item.revenueRecovered || 0),
        0,
      ),
    [bailItems],
  );

  const activeBailBreakdown = useMemo(
    () => bailItems.filter((item) => item.status !== "Recovered"),
    [bailItems],
  );

  const lowStockItems = useMemo(
    () =>
      countedItems.filter(
        (item) => item.quantity > 0 && item.quantity <= LOW_STOCK_THRESHOLD,
      ),
    [countedItems],
  );

  const dashboardSummaryTotals = useMemo(
    () => ({
      revenue: dashboardFilteredSales.reduce(
        (s, x) => s + Number(x.totalSellingPrice || 0),
        0,
      ),
      units: dashboardFilteredSales.reduce(
        (s, x) => s + Number(x.quantitySold || 0),
        0,
      ),
    }),
    [dashboardFilteredSales],
  );

  const filteredSalesTotals = useMemo(
    () => ({
      revenue: filteredSales.reduce(
        (s, x) => s + Number(x.totalSellingPrice || 0),
        0,
      ),
      profit: filteredSales.reduce((s, x) => s + Number(x.profit || 0), 0),
      units: filteredSales.reduce((s, x) => s + Number(x.quantitySold || 0), 0),
    }),
    [filteredSales],
  );

  const marginPercent = (sale) => {
    if (!sale.costValue || sale.costValue === 0) return null;
    return Math.round(
      ((sale.totalSellingPrice - sale.costValue) / sale.totalSellingPrice) *
        100,
    );
  };

  // Debtor computed values
  const totalDebtOwing = useMemo(
    () =>
      debtors
        .filter((d) => d.status === "Owing")
        .reduce((sum, d) => sum + Number(d.balance || 0), 0),
    [debtors],
  );

  const owingDebtorsCount = useMemo(
    () => debtors.filter((d) => d.status === "Owing").length,
    [debtors],
  );

  const filteredDebtors = useMemo(() => {
    let list = debtors;
    if (debtorFilter === "owing")
      list = list.filter((d) => d.status === "Owing");
    if (debtorFilter === "cleared")
      list = list.filter((d) => d.status === "Cleared");
    if (debtorSearch.trim()) {
      const q = debtorSearch.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.contact && d.contact.toLowerCase().includes(q)) ||
          (d.product && d.product.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [debtors, debtorFilter, debtorSearch]);

  /* =======================================================
     8. STOCK HANDLERS
  ======================================================= */
  const addInventory = () => {
    if (!itemName.trim()) {
      showMessage("Please enter product name.", "error");
      return;
    }
    if (!itemTotalCost) {
      showMessage("Please enter total cost.", "error");
      return;
    }

    if (stockMode === "counted") {
      if (!itemQuantity) {
        showMessage("Please enter quantity.", "error");
        return;
      }
      const quantity = Number(itemQuantity);
      const totalCost = Number(itemTotalCost);
      const manualUnitCost = Number(itemUnitCost || 0);
      if (quantity <= 0) {
        showMessage("Quantity must be greater than 0.", "error");
        return;
      }
      const computedUnitCost =
        manualUnitCost > 0 ? manualUnitCost : totalCost / quantity;

      if (isEditingStock && editingItemId) {
        setInventory((prev) =>
          prev.map((item) =>
            item.id === editingItemId
              ? {
                  ...item,
                  name: itemName.trim(),
                  category: itemCategory,
                  mode: "counted",
                  quantity,
                  totalCost,
                  unitCost: computedUnitCost,
                  sellingPricePerUnit: Number(itemSellingPrice || 0),
                  bailCount: 0,
                  recoveryBalance: totalCost,
                  status: quantity <= 0 ? "Sold Out" : "Active",
                }
              : item,
          ),
        );
        showMessage("Stock updated.", "success");
      } else {
        const newItem = {
          id: Date.now(),
          name: itemName.trim(),
          category: itemCategory,
          mode: "counted",
          quantity,
          quantitySold: 0,
          totalCost,
          unitCost: computedUnitCost,
          sellingPricePerUnit: Number(itemSellingPrice || 0),
          revenueRecovered: 0,
          recoveryBalance: totalCost,
          bailCount: 0,
          status: "Active",
          createdAt: new Date().toLocaleString(),
        };
        setInventory((prev) => [newItem, ...prev]);
        showMessage("Counted stock added.", "success");
      }
    } else {
      const totalCost = Number(itemTotalCost);
      const sellingPrice = Number(itemSellingPrice || 0);
      const bailCount = Number(itemBailCount || 1);
      const bailLabel = `${itemName.trim()} - ${new Date().toLocaleDateString()}`;
      if (isEditingStock && editingItemId) {
        setInventory((prev) =>
          prev.map((item) =>
            item.id === editingItemId
              ? {
                  ...item,
                  name: itemName.trim(),
                  displayName: item.displayName || bailLabel,
                  category: itemCategory,
                  mode: "bail",
                  totalCost,
                  sellingPricePerUnit: sellingPrice,
                  bailCount,
                  recoveryBalance: Math.max(
                    totalCost - Number(item.revenueRecovered || 0),
                    0,
                  ),
                  status:
                    Math.max(
                      totalCost - Number(item.revenueRecovered || 0),
                      0,
                    ) <= 0
                      ? "Recovered"
                      : "Recovering",
                }
              : item,
          ),
        );
        showMessage("Bail stock updated.", "success");
      } else {
        const newItem = {
          id: Date.now(),
          name: itemName.trim(),
          displayName: bailLabel,
          category: itemCategory,
          mode: "bail",
          quantity: 0,
          quantitySold: 0,
          totalCost,
          unitCost: 0,
          sellingPricePerUnit: sellingPrice,
          revenueRecovered: 0,
          recoveryBalance: totalCost,
          bailCount,
          status: "Recovering",
          createdAt: new Date().toLocaleString(),
        };
        setInventory((prev) => [newItem, ...prev]);
        showMessage("Bail recovery stock added.", "success");
      }
    }
    resetStockForm();
  };

  /* =======================================================
     9. SALES HANDLERS
  ======================================================= */
  const recordSale = () => {
    const selectedItem = inventory.find((item) => String(item.id) === saleItem);
    if (!selectedItem) {
      showMessage("Please select a product.", "error");
      return;
    }
    const qty = Number(saleQuantity || 1);
    const enteredPrice = Number(salePrice || 0);
    if (qty <= 0) {
      showMessage("Quantity sold must be greater than 0.", "error");
      return;
    }

    if (selectedItem.mode === "counted") {
      if (qty > Number(selectedItem.quantity || 0)) {
        showMessage("Not enough stock available.", "error");
        return;
      }
      const unitSellingPrice =
        enteredPrice || Number(selectedItem.sellingPricePerUnit || 0);
      if (!unitSellingPrice) {
        showMessage("Please enter selling price per unit.", "error");
        return;
      }
      const totalSellingPrice = qty * unitSellingPrice;
      const totalCostValue = qty * Number(selectedItem.unitCost || 0);
      const profit = totalSellingPrice - totalCostValue;
      const newSale = {
        id: Date.now(),
        itemId: selectedItem.id,
        name: selectedItem.displayName || selectedItem.name,
        mode: "counted",
        quantitySold: qty,
        unitSellingPrice,
        totalSellingPrice,
        costValue: totalCostValue,
        profit,
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
      };
      setSales((prev) => [newSale, ...prev]);
      setInventory((prev) =>
        prev.map((item) =>
          item.id === selectedItem.id
            ? {
                ...item,
                quantity: Number(item.quantity || 0) - qty,
                quantitySold: Number(item.quantitySold || 0) + qty,
                status:
                  Number(item.quantity || 0) - qty <= 0 ? "Sold Out" : "Active",
              }
            : item,
        ),
      );
      showMessage("Sale recorded.", "success");
    } else {
      const unitSellingPrice =
        enteredPrice || Number(selectedItem.sellingPricePerUnit || 0);
      if (!unitSellingPrice) {
        showMessage("Please enter selling price per unit.", "error");
        return;
      }
      const totalSellingPrice = qty * unitSellingPrice;
      const newSale = {
        id: Date.now(),
        itemId: selectedItem.id,
        name: selectedItem.displayName || selectedItem.name,
        mode: "bail",
        quantitySold: qty,
        unitSellingPrice,
        totalSellingPrice,
        costValue: 0,
        profit: 0,
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
      };
      setSales((prev) => [newSale, ...prev]);
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id !== selectedItem.id) return item;
          const updatedRevenue =
            Number(item.revenueRecovered || 0) + totalSellingPrice;
          const updatedBalance = Math.max(
            Number(item.totalCost || 0) - updatedRevenue,
            0,
          );
          return {
            ...item,
            quantitySold: Number(item.quantitySold || 0) + qty,
            revenueRecovered: updatedRevenue,
            recoveryBalance: updatedBalance,
            status: updatedBalance <= 0 ? "Recovered" : "Recovering",
          };
        }),
      );
      showMessage("Bail sale recorded.", "success");
    }
    setSaleItem("");
    setSaleQuantity("1");
    setSalePrice("");
  };

  /* =======================================================
     10. EXPENSE HANDLERS
  ======================================================= */
  const addExpense = () => {
    if (!expenseName.trim() || !expenseAmount) {
      showMessage("Please enter expense name and amount.", "error");
      return;
    }
    const newExpense = {
      id: Date.now(),
      name: expenseName.trim(),
      amount: Number(expenseAmount),
      date: new Date().toLocaleDateString(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
    setExpenseName("");
    setExpenseAmount("");
    showMessage("Expense added.", "success");
  };

  /* =======================================================
     11. DEBTOR HANDLERS
  ======================================================= */
  const resetDebtorForm = () => {
    setDebtorName("");
    setDebtorContact("");
    setDebtorProduct("");
    setDebtorTotalPrice("");
    setDebtorAmountPaid("");
    setEditingDebtorId(null);
  };

  const addDebtor = () => {
    if (!debtorName.trim()) {
      showMessage("Please enter customer name.", "error");
      return;
    }
    if (!debtorProduct.trim()) {
      showMessage("Please enter product bought.", "error");
      return;
    }
    if (!debtorTotalPrice) {
      showMessage("Please enter total price.", "error");
      return;
    }
    if (!debtorAmountPaid) {
      showMessage("Please enter amount paid.", "error");
      return;
    }

    const totalPrice = Number(debtorTotalPrice);
    const amountPaid = Number(debtorAmountPaid);

    if (amountPaid > totalPrice) {
      showMessage("Amount paid cannot exceed total price.", "error");
      return;
    }

    const balance = totalPrice - amountPaid;

    if (editingDebtorId) {
      setDebtors((prev) =>
        prev.map((d) =>
          d.id === editingDebtorId
            ? {
                ...d,
                name: debtorName.trim(),
                contact: debtorContact.trim(),
                product: debtorProduct.trim(),
                totalPrice,
                amountPaid,
                balance,
                status: balance <= 0 ? "Cleared" : "Owing",
                updatedAt: new Date().toLocaleString(),
              }
            : d,
        ),
      );
      showMessage("Debtor record updated.", "success");
    } else {
      const newDebtor = {
        id: Date.now(),
        name: debtorName.trim(),
        contact: debtorContact.trim(),
        product: debtorProduct.trim(),
        totalPrice,
        amountPaid,
        balance,
        status: balance <= 0 ? "Cleared" : "Owing",
        date: new Date().toLocaleDateString(),
        createdAt: new Date().toLocaleString(),
        payments: [
          {
            amount: amountPaid,
            date: new Date().toLocaleDateString(),
            note: "Initial payment",
          },
        ],
      };
      setDebtors((prev) => [newDebtor, ...prev]);
      showMessage("Debtor added successfully.", "success");
    }
    resetDebtorForm();
  };

  const startEditDebtor = (debtor) => {
    setEditingDebtorId(debtor.id);
    setDebtorName(debtor.name);
    setDebtorContact(debtor.contact || "");
    setDebtorProduct(debtor.product || "");
    setDebtorTotalPrice(String(debtor.totalPrice || ""));
    setDebtorAmountPaid(String(debtor.amountPaid || ""));
  };

  const deleteDebtor = (id) => {
    if (!window.confirm("Delete this debtor record?")) return;
    setDebtors((prev) => prev.filter((d) => d.id !== id));
    showMessage("Debtor record deleted.", "success");
  };

  const markDebtorCleared = (id) => {
    setDebtors((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              amountPaid: d.totalPrice,
              balance: 0,
              status: "Cleared",
              updatedAt: new Date().toLocaleString(),
            }
          : d,
      ),
    );
    showMessage("Marked as fully cleared! 🎉", "success");
  };

  const recordPartPayment = (id) => {
    const amount = Number(partPaymentAmount);
    if (!amount || amount <= 0) {
      showMessage("Please enter a valid amount.", "error");
      return;
    }

    setDebtors((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const newAmountPaid = Number(d.amountPaid || 0) + amount;
        const newBalance = Math.max(
          Number(d.totalPrice || 0) - newAmountPaid,
          0,
        );
        return {
          ...d,
          amountPaid: newAmountPaid,
          balance: newBalance,
          status: newBalance <= 0 ? "Cleared" : "Owing",
          updatedAt: new Date().toLocaleString(),
          payments: [
            ...(d.payments || []),
            {
              amount,
              date: new Date().toLocaleDateString(),
              note: "Part payment",
            },
          ],
        };
      }),
    );

    showMessage(`Payment of ${formatNaira(amount)} recorded.`, "success");
    setPartPaymentDebtorId(null);
    setPartPaymentAmount("");
  };

  /* =======================================================
     12. DELETE HANDLERS
  ======================================================= */
  const deleteInventoryItem = (id) => {
    if (!window.confirm("Delete this product?")) return;
    setInventory((prev) => prev.filter((item) => item.id !== id));
    showMessage("Product deleted.", "success");
  };

  const deleteSale = (id) => {
    if (!window.confirm("Delete this sale record?")) return;
    const saleToDelete = sales.find((s) => s.id === id);
    if (saleToDelete) {
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id !== saleToDelete.itemId) return item;
          if (saleToDelete.mode === "counted") {
            const restoredQuantity =
              Number(item.quantity || 0) +
              Number(saleToDelete.quantitySold || 0);
            return {
              ...item,
              quantity: restoredQuantity,
              quantitySold: Math.max(
                Number(item.quantitySold || 0) -
                  Number(saleToDelete.quantitySold || 0),
                0,
              ),
              status: restoredQuantity <= 0 ? "Sold Out" : "Active",
            };
          } else {
            const newRecovered =
              Number(item.revenueRecovered || 0) -
              Number(saleToDelete.totalSellingPrice || 0);
            const safeRecovered = Math.max(newRecovered, 0);
            const newBalance = Math.max(
              Number(item.totalCost || 0) - safeRecovered,
              0,
            );
            return {
              ...item,
              revenueRecovered: safeRecovered,
              recoveryBalance: newBalance,
              quantitySold: Math.max(
                Number(item.quantitySold || 0) -
                  Number(saleToDelete.quantitySold || 0),
                0,
              ),
              status: newBalance <= 0 ? "Recovered" : "Recovering",
            };
          }
        }),
      );
    }
    setSales((prev) => prev.filter((s) => s.id !== id));
    showMessage("Sale deleted and stock restored.", "success");
  };

  const deleteExpense = (id) => {
    if (!window.confirm("Delete this expense?")) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showMessage("Expense deleted.", "success");
  };

  /* =======================================================
     13. BACKUP / IMPORT HANDLERS
  ======================================================= */
  const exportBackup = () => {
    const backupData = {
      appName: "TradeFlow Pro",
      exportedAt: new Date().toISOString(),
      inventory,
      sales,
      expenses,
      debtors,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tradeflow-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showMessage("Backup exported.", "success");
  };

  const importBackup = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result);
        if (
          !parsed ||
          !Array.isArray(parsed.inventory) ||
          !Array.isArray(parsed.sales) ||
          !Array.isArray(parsed.expenses)
        ) {
          showMessage("Invalid backup file.", "error");
          return;
        }
        if (
          !window.confirm(
            "This will replace current inventory, sales, expenses and debtors. Continue?",
          )
        )
          return;
        setInventory(parsed.inventory);
        setSales(parsed.sales);
        setExpenses(parsed.expenses);
        setDebtors(parsed.debtors || []);
        resetStockForm();
        setSaleItem("");
        setSaleQuantity("1");
        setSalePrice("");
        setExpenseName("");
        setExpenseAmount("");
        resetDebtorForm();
        showMessage("Backup restored successfully.", "success");
      } catch (error) {
        console.error("Restore failed:", error);
        showMessage("Failed to restore backup.", "error");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const clearAllData = () => {
    if (!window.confirm("This will DELETE all data. Are you sure?")) return;
    if (!window.confirm("Final confirmation: This cannot be undone. Continue?"))
      return;
    setInventory([]);
    setSales([]);
    setExpenses([]);
    setDebtors([]);
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    resetStockForm();
    setSaleItem("");
    setSaleQuantity("1");
    setSalePrice("");
    setExpenseName("");
    setExpenseAmount("");
    resetDebtorForm();
    showMessage("All data cleared.", "success");
  };

  /* =======================================================
     PIN HANDLERS
  ======================================================= */
  const continueWithoutPin = () => {
    localStorage.setItem("tradeflow_pro_security_mode", "no_pin");
    setHasChosenSecurityMode(true);
    setIsUnlocked(true);
    setIsSettingPin(false);
    showMessage("PIN skipped. You can enable it later in Security.", "info");
  };

  const savePin = () => {
    if (!pinInput || pinInput.length < 4) {
      showMessage("PIN must be at least 4 digits.", "error");
      return;
    }
    localStorage.setItem("tradeflow_pro_pin", pinInput);
    localStorage.setItem("tradeflow_pro_security_mode", "pin");
    setPin(pinInput);
    setPinInput("");
    setHasChosenSecurityMode(true);
    setIsSettingPin(false);
    setIsUnlocked(true);
    showMessage("PIN created successfully.", "success");
  };

  const unlockWithPin = () => {
    if (pinInput === pin) {
      setIsUnlocked(true);
      setPinInput("");
      showMessage("Unlocked.", "success");
    } else showMessage("Incorrect PIN.", "error");
  };

  const backToSecurityChoice = () => {
    localStorage.removeItem("tradeflow_pro_security_mode");
    localStorage.removeItem("tradeflow_pro_pin");
    setPin("");
    setPinInput("");
    setIsUnlocked(true);
    setIsSettingPin(false);
    setHasChosenSecurityMode(false);
    showMessage("Security choice reset.", "info");
  };

  const logoutApp = () => {
    setIsUnlocked(false);
    setPinInput("");
  };

  const resetPin = () => {
    if (!window.confirm("This will remove the current PIN. Continue?")) return;
    localStorage.removeItem("tradeflow_pro_pin");
    localStorage.setItem("tradeflow_pro_security_mode", "no_pin");
    setPin("");
    setPinInput("");
    setIsUnlocked(true);
    setIsSettingPin(false);
    setHasChosenSecurityMode(true);
    showMessage("PIN removed. App will now open without PIN.", "info");
  };

  /* =======================================================
     SECURITY / PIN SCREENS
  ======================================================= */
  if (!hasChosenSecurityMode) {
    return (
      <LockScreen>
        <p style={styles.lockText}>
          Do you want to protect this app with a PIN?
        </p>
        <PressableButton
          onClick={() => {
            setIsSettingPin(true);
            setHasChosenSecurityMode(true);
          }}
          style={styles.primaryButton}
        >
          Create PIN
        </PressableButton>
        <div style={styles.subSection}>
          <PressableButton
            onClick={continueWithoutPin}
            style={styles.secondaryButton}
          >
            Continue Without PIN
          </PressableButton>
        </div>
      </LockScreen>
    );
  }

  if (isSettingPin) {
    return (
      <LockScreen>
        <p style={styles.lockText}>Set a PIN (minimum 4 digits)</p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter new PIN"
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && savePin()}
          style={styles.input}
        />
        <PressableButton onClick={savePin} style={styles.primaryButton}>
          Save PIN
        </PressableButton>
        <div style={styles.subSection}>
          <PressableButton
            onClick={continueWithoutPin}
            style={styles.secondaryButton}
          >
            Skip PIN
          </PressableButton>
        </div>
      </LockScreen>
    );
  }

  if (!isUnlocked && pin) {
    return (
      <LockScreen>
        <p style={styles.lockText}>Enter your PIN to continue</p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          placeholder="Enter PIN"
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && unlockWithPin()}
          style={styles.input}
        />
        <PressableButton onClick={unlockWithPin} style={styles.primaryButton}>
          Unlock App
        </PressableButton>
        <div style={styles.subSection}>
          <PressableButton
            onClick={backToSecurityChoice}
            style={styles.secondaryButton}
          >
            Back to Security Choice
          </PressableButton>
        </div>
        <div style={styles.subSection}>
          <PressableButton onClick={resetPin} style={styles.secondaryButton}>
            Remove PIN
          </PressableButton>
        </div>
      </LockScreen>
    );
  }

  /* =======================================================
     15. RENDER — MAIN APP
  ======================================================= */
  return (
    <div style={styles.app}>
      {/* ================= HEADER ================= */}
      <header style={styles.header}>
        <img src={logo} alt="BSC Logo" style={styles.logo} />
        <div style={styles.brandWrap}>
          <h1 style={styles.brandTitle}>
            Trade<span style={styles.brandAccent}>Flow</span>{" "}
            <span style={styles.proBadge}>Pro</span>
          </h1>
          <p style={styles.tagline}>Powered by Brilliant Services Co.</p>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main style={styles.main}>
        {/* ---------- STATS ---------- */}
        <div style={styles.statsGrid}>
          <StatCard label="Sales" value={formatNaira(totalSales)} />
          <StatCard
            label="Net Profit"
            value={formatNaira(netProfit)}
            highlight={netProfit >= 0}
            danger={netProfit < 0}
          />
          <StatCard
            label="Expenses"
            value={formatNaira(totalExpenses)}
            danger
          />
          <StatCard label="Counted Units" value={totalStockUnits} />
          <StatCard label="Counted Products" value={countedProductsCount} />
          <StatCard label="Active Bails" value={activeBailsCount} />
          <StatCard
            label="Bail Recovery"
            value={formatNaira(totalBailRecovered)}
          />
          <StatCard
            label="Recovery Left"
            value={formatNaira(totalRecoveryBalance)}
          />
          <StatCard
            label="Debtors"
            value={owingDebtorsCount}
            danger={owingDebtorsCount > 0}
          />
          <StatCard
            label="Total Debt Owed"
            value={formatNaira(totalDebtOwing)}
            danger={totalDebtOwing > 0}
          />
        </div>

        {/* ---------- MESSAGE TOAST ---------- */}
        {message && (
          <div
            style={{
              ...styles.messageBox,
              ...(message.type === "success" ? styles.messageSuccess : {}),
              ...(message.type === "error" ? styles.messageError : {}),
              opacity: messageVisible ? 1 : 0,
              transform: messageVisible ? "translateY(0)" : "translateY(-12px)",
              transition: "opacity 0.25s ease, transform 0.25s ease",
            }}
          >
            {message.type === "success"
              ? "✅ "
              : message.type === "error"
                ? "❌ "
                : "ℹ️ "}
            {message.text}
          </div>
        )}

        {/* ================= DASHBOARD TAB ================= */}
        {activeTab === "dashboard" && (
          <>
            {lowStockItems.length > 0 && (
              <div style={styles.alertCard}>
                <span style={styles.alertIcon}>⚠️</span>
                <div>
                  <div style={styles.alertTitle}>Low Stock Alert</div>
                  <div style={styles.alertText}>
                    {lowStockItems
                      .map((i) => `${i.name} (${i.quantity} left)`)
                      .join(" • ")}
                  </div>
                </div>
              </div>
            )}

            {owingDebtorsCount > 0 && (
              <div
                style={{
                  ...styles.alertCard,
                  background: "#fef2f2",
                  border: "1px solid #fca5a5",
                }}
              >
                <span style={styles.alertIcon}>💳</span>
                <div>
                  <div style={{ ...styles.alertTitle, color: "#991b1b" }}>
                    Outstanding Debts
                  </div>
                  <div style={{ ...styles.alertText, color: "#7f1d1d" }}>
                    {owingDebtorsCount} customer
                    {owingDebtorsCount > 1 ? "s" : ""} owe
                    {owingDebtorsCount === 1 ? "s" : ""} a total of{" "}
                    {formatNaira(totalDebtOwing)}
                  </div>
                </div>
              </div>
            )}

            <Section title="Add Stock">
              <select
                value={stockMode}
                onChange={(e) => setStockMode(e.target.value)}
                style={styles.input}
              >
                <option value="counted">Counted Stock</option>
                <option value="bail">Bail Recovery</option>
              </select>
              <Input
                placeholder="Product Name"
                value={itemName}
                onChange={setItemName}
              />
              <Select
                value={itemCategory}
                onChange={setItemCategory}
                options={CATEGORIES}
              />
              {stockMode === "counted" ? (
                <>
                  <Input
                    type="number"
                    placeholder="Quantity"
                    value={itemQuantity}
                    onChange={setItemQuantity}
                  />
                  <Input
                    type="number"
                    placeholder="Total Cost Price"
                    value={itemTotalCost}
                    onChange={setItemTotalCost}
                  />
                  <Input
                    type="number"
                    placeholder="Unit Cost (optional)"
                    value={itemUnitCost}
                    onChange={setItemUnitCost}
                  />
                  <Input
                    type="number"
                    placeholder="Selling Price per Unit (optional)"
                    value={itemSellingPrice}
                    onChange={setItemSellingPrice}
                  />
                </>
              ) : (
                <>
                  <Input
                    type="number"
                    placeholder="Number of Bails"
                    value={itemBailCount}
                    onChange={setItemBailCount}
                  />
                  <Input
                    type="number"
                    placeholder="Total Bail Cost"
                    value={itemTotalCost}
                    onChange={setItemTotalCost}
                  />
                  <Input
                    type="number"
                    placeholder="Selling Price per Unit"
                    value={itemSellingPrice}
                    onChange={setItemSellingPrice}
                  />
                </>
              )}
              <PressableButton
                onClick={addInventory}
                style={styles.primaryButton}
              >
                {isEditingStock ? "Update Stock" : "Save Stock"}
              </PressableButton>
              {isEditingStock && (
                <PressableButton
                  onClick={resetStockForm}
                  style={styles.secondaryButton}
                >
                  Cancel Edit
                </PressableButton>
              )}
            </Section>

            <Section title="Quick Summary">
              <div style={styles.filterRow}>
                {["today", "yesterday", "this_month", "pick"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setDashboardSummaryFilter(f)}
                    style={
                      dashboardSummaryFilter === f
                        ? styles.activeFilterBtn
                        : styles.filterBtn
                    }
                  >
                    {f === "today"
                      ? "Today"
                      : f === "yesterday"
                        ? "Yesterday"
                        : f === "this_month"
                          ? "This Month"
                          : "📅 Date"}
                  </button>
                ))}
              </div>
              {dashboardSummaryFilter === "pick" && (
                <input
                  type="date"
                  value={dashboardDatePick}
                  onChange={(e) => setDashboardDatePick(e.target.value)}
                  style={{ ...styles.input, marginBottom: "10px" }}
                />
              )}
              {dashboardSalesSummary.length === 0 ? (
                <EmptyState
                  icon="💰"
                  text="No sales yet for this period."
                  hint="Head to the Sales tab to record your first sale."
                />
              ) : (
                <>
                  {dashboardSalesSummary.map((item) => (
                    <div key={item.name} style={styles.listItem}>
                      <div>
                        <div style={styles.itemTitle}>{item.name}</div>
                        <div style={styles.itemMeta}>
                          {item.quantity} units sold
                        </div>
                      </div>
                      <div style={styles.amount}>
                        {formatNaira(item.amount)}
                      </div>
                    </div>
                  ))}
                  <div style={styles.summaryFooter}>
                    <span>
                      Total:{" "}
                      <strong>
                        {formatNaira(dashboardSummaryTotals.revenue)}
                      </strong>
                    </span>
                    <span>{dashboardSummaryTotals.units} units sold</span>
                  </div>
                </>
              )}
            </Section>

            <Section title="Active Bail Summary">
              {activeBailBreakdown.length === 0 ? (
                <EmptyState
                  icon="🏷️"
                  text="No active bails yet."
                  hint="Add a bail recovery item from the Add Stock form."
                />
              ) : (
                activeBailBreakdown.map((item) => {
                  const recoveredPct =
                    item.totalCost > 0
                      ? Math.min(
                          Math.round(
                            (item.revenueRecovered / item.totalCost) * 100,
                          ),
                          100,
                        )
                      : 0;
                  return (
                    <div key={item.id} style={styles.listItem}>
                      <div style={styles.flexGrow}>
                        <div
                          style={styles.itemTitle}
                        >{`Bail ${item.displayName || item.name}`}</div>
                        <div style={styles.itemMeta}>
                          Sold: {item.quantitySold || 0} units • Recovered:{" "}
                          {formatNaira(item.revenueRecovered)}
                        </div>
                        <div style={styles.progressTrack}>
                          <div
                            style={{
                              ...styles.progressFill,
                              width: `${recoveredPct}%`,
                            }}
                          />
                        </div>
                        <div style={styles.progressLabel}>
                          {recoveredPct}% recovered
                        </div>
                      </div>
                      <div style={styles.amount}>
                        Left: {formatNaira(item.recoveryBalance)}
                      </div>
                    </div>
                  );
                })
              )}
            </Section>
          </>
        )}

        {/* ================= INVENTORY TAB ================= */}
        {activeTab === "inventory" && (
          <Section title="Current Stock">
            <input
              type="text"
              placeholder="Search by name or category..."
              value={inventorySearch}
              onChange={(e) => setInventorySearch(e.target.value)}
              style={{ ...styles.input, marginBottom: "14px" }}
            />
            {filteredInventory.length === 0 ? (
              <EmptyState
                icon={inventorySearch ? "🔍" : "📦"}
                text={
                  inventorySearch
                    ? "No products match your search."
                    : "No products added yet."
                }
                hint={
                  inventorySearch
                    ? "Try a different name or category."
                    : "Go to Home to add your first product."
                }
              />
            ) : (
              filteredInventory.map((item) => {
                const isLowStock =
                  item.mode === "counted" &&
                  item.quantity > 0 &&
                  item.quantity <= LOW_STOCK_THRESHOLD;
                return (
                  <div key={item.id} style={styles.listItem}>
                    <div style={styles.flexGrow}>
                      <div style={styles.itemTitleRow}>
                        <span style={styles.itemTitle}>
                          {item.mode === "bail"
                            ? `Bail ${item.displayName || item.name}`
                            : item.name}
                        </span>
                        {isLowStock && (
                          <span style={styles.lowStockBadge}>Low Stock</span>
                        )}
                        {item.status === "Sold Out" && (
                          <span style={styles.soldOutBadge}>Sold Out</span>
                        )}
                        {item.status === "Recovered" && (
                          <span style={styles.recoveredBadge}>Recovered</span>
                        )}
                      </div>
                      <div style={styles.itemMeta}>
                        {item.mode === "counted"
                          ? `${item.quantity} left • Unit Cost: ${formatNaira(item.unitCost)}${item.sellingPricePerUnit ? ` • Sell: ${formatNaira(item.sellingPricePerUnit)}` : ""}`
                          : `Recovered: ${formatNaira(item.revenueRecovered)} • Balance: ${formatNaira(item.recoveryBalance)}`}
                      </div>
                      <div style={styles.itemMeta}>
                        {item.category} •{" "}
                        {item.mode === "bail" ? "Bail" : "Counted"} •{" "}
                        {item.createdAt}
                      </div>
                      <div style={styles.actionRow}>
                        <button
                          style={styles.editBtn}
                          onClick={() => startEditInventory(item)}
                        >
                          Edit
                        </button>
                        <button
                          style={styles.deleteBtn}
                          onClick={() => deleteInventoryItem(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div style={styles.amount}>
                      {item.mode === "counted"
                        ? formatNaira(item.totalCost)
                        : formatNaira(item.recoveryBalance)}
                    </div>
                  </div>
                );
              })
            )}
          </Section>
        )}

        {/* ================= SALES TAB ================= */}
        {activeTab === "sales" && (
          <Section title="Log Sale">
            <select
              value={saleItem}
              onChange={(e) => setSaleItem(e.target.value)}
              style={styles.input}
            >
              <option value="">Select Product</option>
              {inventory
                .filter(
                  (item) =>
                    item.status !== "Sold Out" && item.status !== "Recovered",
                )
                .map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.mode === "bail"
                      ? `Bail ${item.displayName || item.name} - Recovered: ${formatNaira(item.revenueRecovered)} | Left: ${formatNaira(item.recoveryBalance)}`
                      : `${item.name} - ${item.quantity} left`}
                  </option>
                ))}
            </select>
            <Input
              type="number"
              placeholder="Quantity Sold"
              value={saleQuantity}
              onChange={setSaleQuantity}
            />
            <Input
              type="number"
              placeholder="Selling Price Per Unit"
              value={salePrice}
              onChange={setSalePrice}
            />
            <PressableButton onClick={recordSale} style={styles.primaryButton}>
              Confirm Sale
            </PressableButton>

            <div style={styles.subSection}>
              <div style={styles.filterRow}>
                {["today", "yesterday", "all", "pick"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setSalesFilter(f)}
                    style={
                      salesFilter === f
                        ? styles.activeFilterBtn
                        : styles.filterBtn
                    }
                  >
                    {f === "today"
                      ? "Today"
                      : f === "yesterday"
                        ? "Yesterday"
                        : f === "all"
                          ? "All"
                          : "📅 Date"}
                  </button>
                ))}
              </div>
              {salesFilter === "pick" && (
                <input
                  type="date"
                  value={salesDatePick}
                  onChange={(e) => setSalesDatePick(e.target.value)}
                  style={{ ...styles.input, marginBottom: "10px" }}
                />
              )}
              <h3 style={styles.subTitle}>Sales History</h3>
              {filteredSales.length > 0 && (
                <div style={styles.runningTotalBar}>
                  <span>💰 {formatNaira(filteredSalesTotals.revenue)}</span>
                  <span>📦 {filteredSalesTotals.units} units</span>
                  {filteredSalesTotals.profit > 0 && (
                    <span style={{ color: "#16a34a" }}>
                      +{formatNaira(filteredSalesTotals.profit)} profit
                    </span>
                  )}
                </div>
              )}
              {filteredSales.length === 0 ? (
                <EmptyState
                  icon="🧾"
                  text="No sales for this period."
                  hint="Try switching to All or pick a different date."
                />
              ) : (
                filteredSales.map((sale) => {
                  const margin = marginPercent(sale);
                  return (
                    <div key={sale.id} style={styles.listItem}>
                      <div style={styles.flexGrow}>
                        <div style={styles.itemTitle}>{sale.name}</div>
                        <div style={styles.itemMeta}>
                          {sale.quantitySold} units •{" "}
                          {formatNaira(sale.unitSellingPrice)} each
                          {sale.profit > 0 && (
                            <span style={styles.profitTag}>
                              {" "}
                              +{formatNaira(sale.profit)}
                            </span>
                          )}
                          {margin !== null && (
                            <span style={styles.marginTag}>
                              {" "}
                              {margin}% margin
                            </span>
                          )}
                        </div>
                        <div style={styles.itemMeta}>
                          {sale.date} • {sale.time}
                        </div>
                        <div style={styles.actionRow}>
                          <button
                            style={styles.deleteBtn}
                            onClick={() => deleteSale(sale.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <div style={styles.amount}>
                        {formatNaira(sale.totalSellingPrice)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={styles.subSection}>
              <h3 style={styles.subTitle}>Sales Summary by Product</h3>
              {salesSummaryByProduct.length === 0 ? (
                <EmptyState
                  icon="📊"
                  text="No summary for this period."
                  hint="Record a sale above to see it here."
                />
              ) : (
                salesSummaryByProduct.map((item) => (
                  <div key={item.name} style={styles.listItem}>
                    <div>
                      <div style={styles.itemTitle}>{item.name}</div>
                      <div style={styles.itemMeta}>
                        {item.quantity} units sold
                      </div>
                    </div>
                    <div style={styles.amount}>{formatNaira(item.amount)}</div>
                  </div>
                ))
              )}
            </div>
          </Section>
        )}

        {/* ================= EXPENSES TAB ================= */}
        {activeTab === "expenses" && (
          <Section title="Business Expenses">
            <Input
              placeholder="What was the expense for?"
              value={expenseName}
              onChange={setExpenseName}
            />
            <Input
              type="number"
              placeholder="Amount"
              value={expenseAmount}
              onChange={setExpenseAmount}
            />
            <PressableButton onClick={addExpense} style={styles.primaryButton}>
              Record Expense
            </PressableButton>

            <div style={styles.subSection}>
              <div style={styles.filterRow}>
                {["today", "yesterday", "all", "pick"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setExpensesFilter(f)}
                    style={
                      expensesFilter === f
                        ? styles.activeFilterBtn
                        : styles.filterBtn
                    }
                  >
                    {f === "today"
                      ? "Today"
                      : f === "yesterday"
                        ? "Yesterday"
                        : f === "all"
                          ? "All"
                          : "📅 Date"}
                  </button>
                ))}
              </div>
              {expensesFilter === "pick" && (
                <input
                  type="date"
                  value={expensesDatePick}
                  onChange={(e) => setExpensesDatePick(e.target.value)}
                  style={{ ...styles.input, marginBottom: "10px" }}
                />
              )}
              <h3 style={styles.subTitle}>Expense History</h3>
              {filteredExpenses.length === 0 ? (
                <EmptyState
                  icon="🧾"
                  text="No expenses for this period."
                  hint="Record an expense above to track your costs."
                />
              ) : (
                filteredExpenses.map((expense) => (
                  <div key={expense.id} style={styles.listItem}>
                    <div style={styles.flexGrow}>
                      <div style={styles.itemTitle}>{expense.name}</div>
                      <div style={styles.itemMeta}>{expense.date}</div>
                      <div style={styles.actionRow}>
                        <button
                          style={styles.deleteBtn}
                          onClick={() => deleteExpense(expense.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div style={styles.negativeAmount}>
                      -{formatNaira(expense.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Section>
        )}

        {/* ================= DEBTORS TAB ================= */}
        {activeTab === "debtors" && (
          <>
            {/* Summary bar */}
            <div style={styles.debtorSummaryBar}>
              <div style={styles.debtorSummaryItem}>
                <span style={styles.debtorSummaryLabel}>Owing Customers</span>
                <span style={styles.debtorSummaryValue}>
                  {owingDebtorsCount}
                </span>
              </div>
              <div style={styles.debtorSummaryDivider} />
              <div style={styles.debtorSummaryItem}>
                <span style={styles.debtorSummaryLabel}>Total Owed</span>
                <span
                  style={{ ...styles.debtorSummaryValue, color: "#ef4444" }}
                >
                  {formatNaira(totalDebtOwing)}
                </span>
              </div>
            </div>

            {/* Add / Edit Debtor Form */}
            <Section
              title={
                editingDebtorId
                  ? "✏️ Edit Debtor"
                  : "➕ Add Part Payment Customer"
              }
            >
              <Input
                placeholder="Customer Name *"
                value={debtorName}
                onChange={setDebtorName}
              />
              <Input
                placeholder="Phone / Contact (optional)"
                value={debtorContact}
                onChange={setDebtorContact}
              />
              <Input
                placeholder="Product(s) Bought *"
                value={debtorProduct}
                onChange={setDebtorProduct}
              />
              <Input
                type="number"
                placeholder="Total Price of Goods *"
                value={debtorTotalPrice}
                onChange={setDebtorTotalPrice}
              />
              <Input
                type="number"
                placeholder="Amount Paid So Far *"
                value={debtorAmountPaid}
                onChange={setDebtorAmountPaid}
              />

              {debtorTotalPrice &&
                debtorAmountPaid &&
                Number(debtorTotalPrice) > 0 && (
                  <div style={styles.debtorPreview}>
                    <span>
                      Balance:{" "}
                      <strong
                        style={{
                          color:
                            Number(debtorTotalPrice) -
                              Number(debtorAmountPaid) >
                            0
                              ? "#ef4444"
                              : "#16a34a",
                        }}
                      >
                        {formatNaira(
                          Math.max(
                            Number(debtorTotalPrice) - Number(debtorAmountPaid),
                            0,
                          ),
                        )}
                      </strong>
                    </span>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {Number(debtorAmountPaid) >= Number(debtorTotalPrice)
                        ? "✅ Fully Paid"
                        : `${Math.round((Number(debtorAmountPaid) / Number(debtorTotalPrice)) * 100)}% paid`}
                    </span>
                  </div>
                )}

              <PressableButton onClick={addDebtor} style={styles.primaryButton}>
                {editingDebtorId ? "Update Record" : "Save Debtor"}
              </PressableButton>
              {editingDebtorId && (
                <PressableButton
                  onClick={resetDebtorForm}
                  style={styles.secondaryButton}
                >
                  Cancel Edit
                </PressableButton>
              )}
            </Section>

            {/* Filter & Search */}
            <Section title="Debtor Records">
              <input
                type="text"
                placeholder="Search by name, contact or product..."
                value={debtorSearch}
                onChange={(e) => setDebtorSearch(e.target.value)}
                style={{ ...styles.input, marginBottom: "12px" }}
              />
              <div style={styles.filterRow}>
                {[
                  ["owing", "Owing"],
                  ["cleared", "Cleared"],
                  ["all", "All"],
                ].map(([f, label]) => (
                  <button
                    key={f}
                    onClick={() => setDebtorFilter(f)}
                    style={
                      debtorFilter === f
                        ? styles.activeFilterBtn
                        : styles.filterBtn
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              {filteredDebtors.length === 0 ? (
                <EmptyState
                  icon="👥"
                  text="No debtor records found."
                  hint={
                    debtorFilter === "owing"
                      ? "All customers are cleared! 🎉"
                      : "Add a customer above to get started."
                  }
                />
              ) : (
                filteredDebtors.map((debtor) => {
                  const paidPct =
                    debtor.totalPrice > 0
                      ? Math.min(
                          Math.round(
                            (debtor.amountPaid / debtor.totalPrice) * 100,
                          ),
                          100,
                        )
                      : 0;
                  const isExpanded = partPaymentDebtorId === debtor.id;

                  return (
                    <div key={debtor.id} style={styles.debtorCard}>
                      {/* Header row */}
                      <div style={styles.debtorCardHeader}>
                        <div style={styles.debtorAvatar}>
                          {debtor.name.charAt(0).toUpperCase()}
                        </div>
                        <div style={styles.flexGrow}>
                          <div style={styles.debtorCardTitleRow}>
                            <span style={styles.itemTitle}>{debtor.name}</span>
                            <span
                              style={
                                debtor.status === "Cleared"
                                  ? styles.clearedBadge
                                  : styles.owingBadge
                              }
                            >
                              {debtor.status}
                            </span>
                          </div>
                          {debtor.contact && (
                            <div style={styles.debtorContact}>
                              📞 {debtor.contact}
                            </div>
                          )}
                          <div style={styles.itemMeta}>🛍️ {debtor.product}</div>
                        </div>
                      </div>

                      {/* Amounts */}
                      <div style={styles.debtorAmountsRow}>
                        <div style={styles.debtorAmountBox}>
                          <span style={styles.debtorAmountLabel}>
                            Total Price
                          </span>
                          <span style={styles.debtorAmountValue}>
                            {formatNaira(debtor.totalPrice)}
                          </span>
                        </div>
                        <div style={styles.debtorAmountBox}>
                          <span style={styles.debtorAmountLabel}>
                            Amount Paid
                          </span>
                          <span
                            style={{
                              ...styles.debtorAmountValue,
                              color: "#16a34a",
                            }}
                          >
                            {formatNaira(debtor.amountPaid)}
                          </span>
                        </div>
                        <div style={styles.debtorAmountBox}>
                          <span style={styles.debtorAmountLabel}>Balance</span>
                          <span
                            style={{
                              ...styles.debtorAmountValue,
                              color: debtor.balance > 0 ? "#ef4444" : "#16a34a",
                            }}
                          >
                            {formatNaira(debtor.balance)}
                          </span>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div style={styles.progressTrack}>
                        <div
                          style={{
                            ...styles.progressFill,
                            width: `${paidPct}%`,
                            background:
                              debtor.status === "Cleared"
                                ? "linear-gradient(90deg,#16a34a,#4ade80)"
                                : "linear-gradient(90deg,#f59e0b,#fcd34d)",
                          }}
                        />
                      </div>
                      <div style={styles.progressLabel}>
                        {paidPct}% paid • Added {debtor.date}
                      </div>

                      {/* Payment History */}
                      {debtor.payments && debtor.payments.length > 0 && (
                        <div style={styles.paymentHistoryBox}>
                          <div style={styles.paymentHistoryTitle}>
                            💳 Payment History
                          </div>
                          {debtor.payments.map((p, idx) => (
                            <div key={idx} style={styles.paymentHistoryRow}>
                              <div style={styles.paymentHistoryLeft}>
                                <span style={styles.paymentHistoryIndex}>
                                  #{idx + 1}
                                </span>
                                <span style={styles.paymentHistoryNote}>
                                  {p.note || "Payment"}
                                </span>
                              </div>
                              <div style={styles.paymentHistoryRight}>
                                <span style={styles.paymentHistoryAmount}>
                                  {formatNaira(p.amount)}
                                </span>
                                <span style={styles.paymentHistoryDate}>
                                  📅 {p.date}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Part payment input */}
                      {isExpanded && (
                        <div style={styles.partPaymentBox}>
                          <Input
                            type="number"
                            placeholder={`Enter payment amount (balance: ${formatNaira(debtor.balance)})`}
                            value={partPaymentAmount}
                            onChange={setPartPaymentAmount}
                          />
                          <div style={styles.actionRow}>
                            <PressableButton
                              onClick={() => recordPartPayment(debtor.id)}
                              style={{
                                ...styles.primaryButton,
                                fontSize: "13px",
                                padding: "10px",
                              }}
                            >
                              Confirm Payment
                            </PressableButton>
                            <PressableButton
                              onClick={() => {
                                setPartPaymentDebtorId(null);
                                setPartPaymentAmount("");
                              }}
                              style={{
                                ...styles.secondaryButton,
                                marginTop: 0,
                                fontSize: "13px",
                                padding: "10px",
                              }}
                            >
                              Cancel
                            </PressableButton>
                          </div>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div style={styles.actionRow}>
                        {debtor.status === "Owing" && (
                          <>
                            <button
                              style={styles.payBtn}
                              onClick={() => {
                                setPartPaymentDebtorId(
                                  isExpanded ? null : debtor.id,
                                );
                                setPartPaymentAmount("");
                              }}
                            >
                              {isExpanded ? "Close" : "💵 Record Payment"}
                            </button>
                            <button
                              style={styles.clearBtn}
                              onClick={() => markDebtorCleared(debtor.id)}
                            >
                              ✅ Mark Cleared
                            </button>
                          </>
                        )}
                        <button
                          style={styles.editBtn}
                          onClick={() => startEditDebtor(debtor)}
                        >
                          Edit
                        </button>
                        <button
                          style={styles.deleteBtn}
                          onClick={() => deleteDebtor(debtor.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </Section>
          </>
        )}

        {/* ================= SETTINGS TAB ================= */}
        {activeTab === "settings" && (
          <>
            <Section title="Backup">
              <p style={styles.helperText}>
                Export your inventory, sales, expenses and debtors as a backup
                file.
              </p>
              <PressableButton
                onClick={exportBackup}
                style={styles.primaryButton}
              >
                Export Backup
              </PressableButton>
            </Section>

            <Section title="Restore Backup">
              <p style={styles.helperText}>
                Restore a previously exported backup file. This will replace all
                current data.
              </p>
              <label style={styles.uploadLabel}>
                Choose Backup File
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={importBackup}
                  style={styles.hiddenInput}
                />
              </label>
            </Section>

            <Section title="Security">
              <p style={styles.helperText}>
                Protect your business data with a PIN for extra privacy.
              </p>
              {pin ? (
                <>
                  <PressableButton
                    onClick={logoutApp}
                    style={styles.primaryButton}
                  >
                    Lock App
                  </PressableButton>
                  <div style={styles.subSection}>
                    <PressableButton
                      onClick={resetPin}
                      style={styles.secondaryButton}
                    >
                      Remove PIN
                    </PressableButton>
                  </div>
                </>
              ) : (
                <PressableButton
                  onClick={() => {
                    setIsSettingPin(true);
                    setHasChosenSecurityMode(true);
                    setIsUnlocked(false);
                  }}
                  style={styles.primaryButton}
                >
                  Enable PIN Protection
                </PressableButton>
              )}
            </Section>

            <Section title="Danger Zone">
              <p style={styles.helperText}>
                Permanently delete all inventory, sales, expense and debtor
                data. This cannot be undone.
              </p>
              <PressableButton
                onClick={clearAllData}
                style={styles.dangerButton}
              >
                Clear All Data
              </PressableButton>
            </Section>

            <div style={styles.versionCard}>
              <div style={styles.versionTitle}>TradeFlow Pro</div>
              <div style={styles.versionMeta}>
                Powered by Brilliant Services Co.
              </div>
              <div style={styles.versionMeta}>Version 1.2.0</div>
            </div>
          </>
        )}
      </main>

      {/* ================= BOTTOM NAV ================= */}
      <nav style={styles.navBar}>
        {TAB_CONFIG.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={isActive ? styles.activeNavButton : styles.navButton}
            >
              <span style={styles.navIcon}>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.key === "debtors" && owingDebtorsCount > 0 && (
                <span style={styles.navBadge}>{owingDebtorsCount}</span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */
function LockScreen({ children }) {
  return (
    <div style={styles.lockScreen}>
      <div style={styles.lockCard}>
        <img src={logo} alt="BSC Logo" style={styles.lockLogo} />
        <h1 style={styles.lockTitle}>TradeFlow Pro</h1>
        {children}
      </div>
    </div>
  );
}

function PressableButton({ onClick, style, children }) {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      style={{
        ...style,
        transform: pressed ? "scale(0.97)" : "scale(1)",
        opacity: pressed ? 0.88 : 1,
        transition: "transform 0.1s ease, opacity 0.1s ease",
      }}
    >
      {children}
    </button>
  );
}

function StatCard({ label, value, highlight, danger }) {
  return (
    <div style={styles.statCard}>
      <span style={styles.statLabel}>{label}</span>
      <span
        style={{
          ...styles.statValue,
          color: highlight ? "#16a34a" : danger ? "#ef4444" : "#0f172a",
        }}
      >
        {value}
      </span>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section style={styles.section}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

function Input({ value, onChange, placeholder, type = "text" }) {
  return (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={styles.input}
    />
  );
}

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={styles.input}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function EmptyState({ text, hint, icon }) {
  return (
    <div style={styles.emptyStateWrap}>
      {icon && <div style={styles.emptyIcon}>{icon}</div>}
      <p style={styles.emptyText}>{text}</p>
      {hint && <p style={styles.emptyHint}>{hint}</p>}
    </div>
  );
}

/* =========================================================
   STYLES
========================================================= */
const styles = {
  app: {
    minHeight: "100vh",
    background: "#f8fafc",
    fontFamily: "system-ui, sans-serif",
    paddingBottom: "95px",
  },
  header: {
    textAlign: "center",
    padding: "14px 16px 12px",
    background:
      "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #6d28d9 100%)",
    color: "white",
    borderBottomLeftRadius: "32px",
    borderBottomRightRadius: "32px",
    maxWidth: "480px",
    margin: "0 auto",
    boxShadow: "0 6px 20px rgba(38, 34, 34, 0.15)",
  },
  logo: {
    width: "80px",
    height: "80px",
    borderRadius: "18px",
    marginBottom: "4px",
    border: "2px solid #d4af37",
    boxShadow: "0 0 20px rgba(212,175,55,0.4)",
    background: "#fff",
  },
  brandWrap: { marginTop: "4px" },
  brandTitle: {
    margin: "4px 0 2px",
    fontSize: "25px",
    fontWeight: "900",
    color: "#ffffff",
  },
  proBadge: {
    color: "#ffffff",
    background: "rgba(255,255,255,0.12)",
    padding: "2px 8px",
    borderRadius: "10px",
    fontSize: "18px",
    verticalAlign: "middle",
  },
  brandAccent: { color: "#d4af37" },
  tagline: {
    margin: 0,
    fontSize: "12px",
    color: "#cbd5e1",
    letterSpacing: "2px",
    fontWeight: "800",
  },
  main: {
    maxWidth: "480px",
    margin: "0 auto",
    padding: "16px",
    marginTop: "8px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "12px",
    marginTop: "8px",
    marginBottom: "18px",
  },
  statCard: {
    background: "#ffffff",
    padding: "14px 12px",
    borderRadius: "18px",
    boxShadow: "0 14px 30px rgba(0,0,0,0.10)",
    textAlign: "center",
    border: "1px solid #f1f5f9",
  },
  statLabel: {
    fontSize: "11px",
    display: "block",
    color: "#64748b",
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: "6px",
  },
  statValue: { fontSize: "16px", fontWeight: "800" },
  messageBox: {
    background: "#fef3c7",
    color: "#92400e",
    border: "1px solid #fcd34d",
    borderRadius: "12px",
    padding: "10px 12px",
    marginBottom: "16px",
    fontSize: "13px",
    fontWeight: "600",
  },
  messageSuccess: {
    background: "#dcfce7",
    color: "#166534",
    border: "1px solid #86efac",
  },
  messageError: {
    background: "#fee2e2",
    color: "#991b1b",
    border: "1px solid #fca5a5",
  },
  section: {
    background: "white",
    padding: "18px",
    borderRadius: "20px",
    boxShadow: "0 8px 24px rgba(15, 23, 42, 0.05)",
    marginBottom: "16px",
  },
  sectionTitle: {
    fontSize: "15px",
    marginTop: 0,
    marginBottom: "14px",
    color: "#334155",
    borderBottom: "1px solid #e2e8f0",
    paddingBottom: "10px",
  },
  input: {
    width: "100%",
    padding: "13px 14px",
    marginBottom: "12px",
    borderRadius: "12px",
    border: "1px solid #cbd5e1",
    outline: "none",
    boxSizing: "border-box",
    fontSize: "14px",
    background: "#fff",
  },
  primaryButton: {
    width: "100%",
    padding: "14px",
    background: "#0f172a",
    color: "#d4af37",
    border: "1px solid #d4af37",
    borderRadius: "12px",
    fontWeight: "700",
    fontSize: "14px",
    cursor: "pointer",
  },
  secondaryButton: {
    width: "100%",
    padding: "12px",
    background: "#f8fafc",
    color: "#475569",
    border: "1px solid #cbd5e1",
    borderRadius: "12px",
    fontWeight: "700",
    fontSize: "14px",
    cursor: "pointer",
    marginTop: "8px",
  },
  subSection: { marginTop: "18px" },
  subTitle: { fontSize: "13px", color: "#64748b", marginBottom: "10px" },
  listItem: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    padding: "12px 0",
    borderBottom: "1px solid #f1f5f9",
  },
  flexGrow: { flex: 1 },
  itemTitleRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  itemTitle: { fontSize: "14px", fontWeight: "700", color: "#0f172a" },
  itemMeta: { fontSize: "12px", color: "#64748b", marginTop: "4px" },
  amount: {
    fontWeight: "800",
    fontSize: "14px",
    color: "#0f172a",
    whiteSpace: "nowrap",
  },
  negativeAmount: {
    fontWeight: "800",
    fontSize: "14px",
    color: "#ef4444",
    whiteSpace: "nowrap",
  },
  emptyStateWrap: { textAlign: "center", padding: "16px 8px" },
  emptyIcon: { fontSize: "28px", marginBottom: "6px" },
  emptyText: {
    color: "#94a3b8",
    fontSize: "13px",
    margin: "0 0 4px",
    fontWeight: "600",
  },
  emptyHint: { color: "#cbd5e1", fontSize: "12px", margin: 0 },
  actionRow: {
    display: "flex",
    gap: "8px",
    marginTop: "8px",
    flexWrap: "wrap",
  },
  editBtn: {
    background: "#e0e7ff",
    color: "#3730a3",
    border: "none",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "700",
  },
  deleteBtn: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "700",
  },
  payBtn: {
    background: "#fef3c7",
    color: "#92400e",
    border: "none",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "700",
  },
  clearBtn: {
    background: "#dcfce7",
    color: "#166534",
    border: "none",
    padding: "6px 10px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "700",
  },
  filterRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginBottom: "12px",
  },
  filterBtn: {
    border: "1px solid #cbd5e1",
    background: "#fff",
    color: "#475569",
    padding: "8px 12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "12px",
  },
  activeFilterBtn: {
    border: "1px solid #1e1b4b",
    background: "#1e1b4b",
    color: "#fff",
    padding: "8px 12px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "12px",
  },
  lowStockBadge: {
    background: "#fef9c3",
    color: "#854d0e",
    fontSize: "10px",
    fontWeight: "700",
    padding: "2px 7px",
    borderRadius: "6px",
  },
  soldOutBadge: {
    background: "#fee2e2",
    color: "#991b1b",
    fontSize: "10px",
    fontWeight: "700",
    padding: "2px 7px",
    borderRadius: "6px",
  },
  recoveredBadge: {
    background: "#dcfce7",
    color: "#166534",
    fontSize: "10px",
    fontWeight: "700",
    padding: "2px 7px",
    borderRadius: "6px",
  },
  owingBadge: {
    background: "#fee2e2",
    color: "#991b1b",
    fontSize: "10px",
    fontWeight: "700",
    padding: "2px 7px",
    borderRadius: "6px",
  },
  clearedBadge: {
    background: "#dcfce7",
    color: "#166534",
    fontSize: "10px",
    fontWeight: "700",
    padding: "2px 7px",
    borderRadius: "6px",
  },
  profitTag: { color: "#16a34a", fontWeight: "700" },
  marginTag: {
    color: "#7c3aed",
    fontWeight: "700",
    fontSize: "11px",
    background: "#ede9fe",
    borderRadius: "5px",
    padding: "1px 5px",
    marginLeft: "4px",
  },
  runningTotalBar: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "6px",
    background: "linear-gradient(135deg, #1e1b4b, #4c1d95)",
    color: "#fff",
    borderRadius: "12px",
    padding: "10px 14px",
    fontSize: "12px",
    fontWeight: "700",
    marginBottom: "12px",
  },
  summaryFooter: {
    display: "flex",
    justifyContent: "space-between",
    borderTop: "1px solid #e2e8f0",
    paddingTop: "10px",
    marginTop: "4px",
    fontSize: "13px",
    color: "#334155",
    fontWeight: "600",
  },
  alertCard: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    background: "#fefce8",
    border: "1px solid #fcd34d",
    borderRadius: "14px",
    padding: "12px 14px",
    marginBottom: "14px",
  },
  alertIcon: { fontSize: "18px", lineHeight: 1, marginTop: "1px" },
  alertTitle: {
    fontSize: "13px",
    fontWeight: "800",
    color: "#92400e",
    marginBottom: "2px",
  },
  alertText: { fontSize: "12px", color: "#78350f", lineHeight: 1.4 },
  progressTrack: {
    height: "6px",
    background: "#e2e8f0",
    borderRadius: "99px",
    marginTop: "8px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "linear-gradient(90deg, #16a34a, #4ade80)",
    borderRadius: "99px",
    transition: "width 0.4s ease",
  },
  progressLabel: {
    fontSize: "11px",
    color: "#64748b",
    marginTop: "3px",
    fontWeight: "600",
  },

  // Debtor-specific styles
  debtorSummaryBar: {
    display: "flex",
    background: "linear-gradient(135deg, #1e1b4b, #4c1d95)",
    borderRadius: "16px",
    padding: "14px 18px",
    marginBottom: "16px",
    alignItems: "center",
    justifyContent: "space-around",
  },
  debtorSummaryItem: { textAlign: "center" },
  debtorSummaryLabel: {
    display: "block",
    fontSize: "11px",
    color: "#cbd5e1",
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: "4px",
  },
  debtorSummaryValue: { fontSize: "20px", fontWeight: "900", color: "#fff" },
  debtorSummaryDivider: {
    width: "1px",
    height: "40px",
    background: "rgba(255,255,255,0.2)",
  },
  debtorCard: {
    background: "#fff",
    border: "1px solid #f1f5f9",
    borderRadius: "16px",
    padding: "14px",
    marginBottom: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
  },
  debtorCardHeader: {
    display: "flex",
    gap: "12px",
    alignItems: "flex-start",
    marginBottom: "12px",
  },
  debtorAvatar: {
    width: "38px",
    height: "38px",
    borderRadius: "50%",
    background: "linear-gradient(135deg,#1e1b4b,#6d28d9)",
    color: "#d4af37",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    fontWeight: "900",
    flexShrink: 0,
  },
  debtorCardTitleRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  debtorContact: { fontSize: "12px", color: "#64748b", marginTop: "2px" },
  debtorAmountsRow: { display: "flex", gap: "8px", marginBottom: "8px" },
  debtorAmountBox: {
    flex: 1,
    background: "#f8fafc",
    borderRadius: "10px",
    padding: "8px 6px",
    textAlign: "center",
  },
  debtorAmountLabel: {
    display: "block",
    fontSize: "10px",
    color: "#94a3b8",
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: "3px",
  },
  debtorAmountValue: { fontSize: "13px", fontWeight: "800", color: "#0f172a" },
  debtorPreview: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#f8fafc",
    borderRadius: "10px",
    padding: "10px 12px",
    marginBottom: "12px",
    fontSize: "13px",
    fontWeight: "600",
    color: "#334155",
  },
  partPaymentBox: {
    background: "#f8fafc",
    borderRadius: "12px",
    padding: "12px",
    marginTop: "10px",
    marginBottom: "4px",
  },
  paymentHistoryBox: {
    background: "#f8fafc",
    borderRadius: "12px",
    padding: "10px 12px",
    marginTop: "10px",
  },
  paymentHistoryTitle: {
    fontSize: "11px",
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: "8px",
    letterSpacing: "0.5px",
  },
  paymentHistoryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: "6px",
    marginBottom: "6px",
    borderBottom: "1px dashed #e2e8f0",
  },
  paymentHistoryLeft: { display: "flex", alignItems: "center", gap: "6px" },
  paymentHistoryIndex: {
    background: "#e0e7ff",
    color: "#3730a3",
    fontSize: "10px",
    fontWeight: "800",
    padding: "2px 6px",
    borderRadius: "6px",
  },
  paymentHistoryNote: { fontSize: "12px", color: "#475569", fontWeight: "600" },
  paymentHistoryRight: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "2px",
  },
  paymentHistoryAmount: {
    fontSize: "13px",
    fontWeight: "800",
    color: "#16a34a",
  },
  paymentHistoryDate: { fontSize: "11px", color: "#94a3b8", fontWeight: "600" },

  versionCard: { textAlign: "center", padding: "20px 16px", color: "#94a3b8" },
  versionTitle: {
    fontSize: "14px",
    fontWeight: "800",
    color: "#64748b",
    marginBottom: "4px",
  },
  versionMeta: { fontSize: "12px", marginBottom: "2px" },
  navBar: {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    display: "flex",
    justifyContent: "space-around",
    background: "rgba(255,255,255,0.96)",
    backdropFilter: "blur(10px)",
    padding: "12px 10px 18px",
    borderTop: "1px solid #e2e8f0",
    boxShadow: "0 -8px 24px rgba(15, 23, 42, 0.06)",
  },
  navButton: {
    background: "none",
    border: "none",
    color: "#475569",
    fontSize: "12px",
    fontWeight: "700",
    padding: "8px 6px",
    borderRadius: "12px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    minWidth: "56px",
    position: "relative",
  },
  activeNavButton: {
    background: "#1e1b4b",
    border: "none",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: "800",
    padding: "8px 6px",
    borderRadius: "12px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    minWidth: "56px",
    position: "relative",
  },
  navIcon: { fontSize: "16px", lineHeight: 1 },
  navBadge: {
    position: "absolute",
    top: "2px",
    right: "4px",
    background: "#ef4444",
    color: "#fff",
    fontSize: "9px",
    fontWeight: "900",
    borderRadius: "99px",
    padding: "1px 5px",
    lineHeight: 1.4,
  },
  helperText: {
    fontSize: "13px",
    color: "#64748b",
    marginTop: 0,
    marginBottom: "12px",
    lineHeight: 1.5,
  },
  uploadLabel: {
    display: "block",
    width: "100%",
    padding: "14px",
    background: "#f8fafc",
    color: "#1e1b4b",
    border: "1px dashed #94a3b8",
    borderRadius: "12px",
    fontWeight: "700",
    fontSize: "14px",
    textAlign: "center",
    cursor: "pointer",
    boxSizing: "border-box",
  },
  hiddenInput: { display: "none" },
  dangerButton: {
    width: "100%",
    padding: "14px",
    background: "#fee2e2",
    color: "#b91c1c",
    border: "1px solid #ef4444",
    borderRadius: "12px",
    fontWeight: "700",
    fontSize: "14px",
    cursor: "pointer",
  },
  lockScreen: {
    minHeight: "100vh",
    background:
      "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #6d28d9 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },
  lockCard: {
    width: "100%",
    maxWidth: "360px",
    background: "#ffffff",
    borderRadius: "24px",
    padding: "24px",
    boxShadow: "0 20px 40px rgba(0,0,0,0.18)",
    textAlign: "center",
  },
  lockLogo: {
    width: "82px",
    height: "82px",
    borderRadius: "18px",
    border: "2px solid #d4af37",
    marginBottom: "12px",
    background: "#fff",
  },
  lockTitle: {
    margin: "0 0 8px",
    fontSize: "26px",
    fontWeight: "900",
    color: "#1e1b4b",
  },
  lockText: { margin: "0 0 16px", color: "#64748b", fontSize: "14px" },
};
