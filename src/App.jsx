import { useEffect, useMemo, useState } from "react";
import logo from "./assets/Bsc-gold.png";

/* =========================================================
   1. APP CONSTANTS
========================================================= */
const STORAGE_KEYS = {
  inventory: "tradeflow_pro_inventory",
  sales: "tradeflow_pro_sales",
  expenses: "tradeflow_pro_expenses",
};

const CATEGORIES = ["Clothes", "Underwear", "Household", "Other"];

const TAB_CONFIG = [
  { key: "dashboard", label: "Home", icon: "🏠" },
  { key: "inventory", label: "Stock", icon: "📦" },
  { key: "sales", label: "Sales", icon: "💰" },
  { key: "expenses", label: "Costs", icon: "🧾" },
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
  const [loaded, setLoaded] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");

  // message: { text: string, type: "info" | "success" | "error" }
  const [message, setMessage] = useState(null);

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
     3E. FILTER / EDIT / SEARCH STATE
  ======================================================= */
  const [salesFilter, setSalesFilter] = useState("today");
  const [expensesFilter, setExpensesFilter] = useState("today");
  const [inventorySearch, setInventorySearch] = useState("");

  const [editingItemId, setEditingItemId] = useState(null);
  const [isEditingStock, setIsEditingStock] = useState(false);

  /* =======================================================
     3F. PIN STATE  (lazy init — safe, no render-time side effects)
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
    setTimeout(() => setMessage(null), 2500);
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
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
    localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
  }, [inventory, sales, expenses, loaded]);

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

  const filteredSales = useMemo(() => {
    if (salesFilter === "all") return sales;
    return sales.filter((s) => s.date === todayString);
  }, [sales, salesFilter, todayString]);

  const filteredExpenses = useMemo(() => {
    if (expensesFilter === "all") return expenses;
    return expenses.filter((e) => e.date === todayString);
  }, [expenses, expensesFilter, todayString]);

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

  const filteredInventory = useMemo(() => {
    if (!inventorySearch.trim()) return inventory;
    const q = inventorySearch.toLowerCase();
    return inventory.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [inventory, inventorySearch]);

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

      if (isEditingStock && editingItemId) {
        setInventory((prev) =>
          prev.map((item) =>
            item.id === editingItemId
              ? {
                  ...item,
                  name: itemName.trim(),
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
        name: selectedItem.name,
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
        name: selectedItem.name,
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
     11. DELETE HANDLERS
  ======================================================= */
  const deleteInventoryItem = (id) => {
    if (!window.confirm("Delete this product?")) return;
    setInventory((prev) => prev.filter((item) => item.id !== id));
    showMessage("Product deleted.", "success");
  };

  const deleteSale = (id) => {
    if (!window.confirm("Delete this sale record?")) return;
    setSales((prev) => prev.filter((s) => s.id !== id));
    showMessage("Sale deleted.", "success");
  };

  const deleteExpense = (id) => {
    if (!window.confirm("Delete this expense?")) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showMessage("Expense deleted.", "success");
  };

  /* =======================================================
     12. BACKUP / IMPORT HANDLERS
  ======================================================= */
  const exportBackup = () => {
    const backupData = {
      appName: "TradeFlow Pro",
      exportedAt: new Date().toISOString(),
      inventory,
      sales,
      expenses,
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
            "This will replace current inventory, sales, and expenses. Continue?",
          )
        )
          return;

        setInventory(parsed.inventory);
        setSales(parsed.sales);
        setExpenses(parsed.expenses);

        resetStockForm();
        setSaleItem("");
        setSaleQuantity("1");
        setSalePrice("");
        setExpenseName("");
        setExpenseAmount("");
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
    localStorage.removeItem(STORAGE_KEYS.inventory);
    localStorage.removeItem(STORAGE_KEYS.sales);
    localStorage.removeItem(STORAGE_KEYS.expenses);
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
    } else {
      showMessage("Incorrect PIN.", "error");
    }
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
        <button
          onClick={() => {
            setIsSettingPin(true);
            setHasChosenSecurityMode(true);
          }}
          style={styles.primaryButton}
        >
          Create PIN
        </button>
        <div style={styles.subSection}>
          <button onClick={continueWithoutPin} style={styles.secondaryButton}>
            Continue Without PIN
          </button>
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
        <button onClick={savePin} style={styles.primaryButton}>
          Save PIN
        </button>
        <div style={styles.subSection}>
          <button onClick={continueWithoutPin} style={styles.secondaryButton}>
            Skip PIN
          </button>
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
        <button onClick={unlockWithPin} style={styles.primaryButton}>
          Unlock App
        </button>
        <div style={styles.subSection}>
          <button onClick={backToSecurityChoice} style={styles.secondaryButton}>
            Back to Security Choice
          </button>
        </div>
        <div style={styles.subSection}>
          <button onClick={resetPin} style={styles.secondaryButton}>
            Remove PIN
          </button>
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
          <StatCard label="Stock Units" value={totalStockUnits} />
          <StatCard label="Products" value={inventory.length} />
          <StatCard
            label="Recovery Left"
            value={formatNaira(totalRecoveryBalance)}
          />
        </div>

        {/* ---------- MESSAGE ---------- */}
        {message && (
          <div
            style={{
              ...styles.messageBox,
              ...(message.type === "success" ? styles.messageSuccess : {}),
              ...(message.type === "error" ? styles.messageError : {}),
            }}
          >
            {message.text}
          </div>
        )}

        {/* ================= DASHBOARD TAB ================= */}
        {activeTab === "dashboard" && (
          <>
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

              <button onClick={addInventory} style={styles.primaryButton}>
                {isEditingStock ? "Update Stock" : "Save Stock"}
              </button>

              {isEditingStock && (
                <button onClick={resetStockForm} style={styles.secondaryButton}>
                  Cancel Edit
                </button>
              )}
            </Section>

            <Section title="Quick Summary">
              {salesSummaryByProduct.length === 0 ? (
                <EmptyState text="No sales summary available yet." />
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
            </Section>

            {/* Backup & Security only shown on dashboard */}
            <Section title="Backup">
              <p style={styles.helperText}>
                Export your inventory, sales, and expenses as a backup file.
              </p>
              <button onClick={exportBackup} style={styles.primaryButton}>
                Export Backup
              </button>

              <div style={styles.subSection}>
                <p style={styles.helperText}>
                  Restore a previously exported backup file.
                </p>
                <label style={styles.uploadLabel}>
                  Restore Backup
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={importBackup}
                    style={styles.hiddenInput}
                  />
                </label>
              </div>

              <div style={styles.subSection}>
                <p style={styles.helperText}>
                  Danger zone: This will permanently remove all data.
                </p>
                <button onClick={clearAllData} style={styles.dangerButton}>
                  Clear All Data
                </button>
              </div>
            </Section>

            <Section title="Security">
              <p style={styles.helperText}>
                Protect business data with a PIN if you want extra privacy.
              </p>
              {pin ? (
                <>
                  <button onClick={logoutApp} style={styles.primaryButton}>
                    Lock App
                  </button>
                  <div style={styles.subSection}>
                    <button onClick={resetPin} style={styles.secondaryButton}>
                      Remove PIN
                    </button>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => {
                    setIsSettingPin(true);
                    setHasChosenSecurityMode(true);
                    setIsUnlocked(false);
                  }}
                  style={styles.primaryButton}
                >
                  Enable PIN Protection
                </button>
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
                text={
                  inventorySearch
                    ? "No products match your search."
                    : "No products added yet."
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
                        <span style={styles.itemTitle}>{item.name}</span>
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
                          ? `${item.quantity} left • Unit Cost: ${formatNaira(item.unitCost)}${
                              item.sellingPricePerUnit
                                ? ` • Sell: ${formatNaira(item.sellingPricePerUnit)}`
                                : ""
                            }`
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
                .filter((item) => item.status !== "Sold Out")
                .map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.name} —{" "}
                    {item.mode === "bail"
                      ? "Bail Recovery"
                      : `${item.quantity} left`}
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

            <button onClick={recordSale} style={styles.primaryButton}>
              Confirm Sale
            </button>

            <div style={styles.subSection}>
              <div style={styles.filterRow}>
                <button
                  onClick={() => setSalesFilter("today")}
                  style={
                    salesFilter === "today"
                      ? styles.activeFilterBtn
                      : styles.filterBtn
                  }
                >
                  Today
                </button>
                <button
                  onClick={() => setSalesFilter("all")}
                  style={
                    salesFilter === "all"
                      ? styles.activeFilterBtn
                      : styles.filterBtn
                  }
                >
                  All
                </button>
              </div>

              <h3 style={styles.subTitle}>Sales History</h3>

              {filteredSales.length === 0 ? (
                <EmptyState text="No sales found." />
              ) : (
                filteredSales.map((sale) => (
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
                ))
              )}
            </div>

            <div style={styles.subSection}>
              <h3 style={styles.subTitle}>Sales Summary by Product</h3>
              {salesSummaryByProduct.length === 0 ? (
                <EmptyState text="No sales summary available." />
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
            <button onClick={addExpense} style={styles.primaryButton}>
              Record Expense
            </button>

            <div style={styles.subSection}>
              <div style={styles.filterRow}>
                <button
                  onClick={() => setExpensesFilter("today")}
                  style={
                    expensesFilter === "today"
                      ? styles.activeFilterBtn
                      : styles.filterBtn
                  }
                >
                  Today
                </button>
                <button
                  onClick={() => setExpensesFilter("all")}
                  style={
                    expensesFilter === "all"
                      ? styles.activeFilterBtn
                      : styles.filterBtn
                  }
                >
                  All
                </button>
              </div>

              <h3 style={styles.subTitle}>Expense History</h3>

              {filteredExpenses.length === 0 ? (
                <EmptyState text="No expenses recorded yet." />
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
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/* =========================================================
   13. SMALL UI COMPONENTS
========================================================= */

// Shared lock screen wrapper — avoids repeating the outer layout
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

function EmptyState({ text }) {
  return <p style={styles.emptyText}>{text}</p>;
}

/* =========================================================
   14. STYLES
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

  statValue: {
    fontSize: "16px",
    fontWeight: "800",
  },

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

  subTitle: {
    fontSize: "13px",
    color: "#64748b",
    marginBottom: "10px",
  },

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

  itemTitle: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#0f172a",
  },

  itemMeta: {
    fontSize: "12px",
    color: "#64748b",
    marginTop: "4px",
  },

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

  emptyText: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "13px",
    padding: "10px 0",
  },

  actionRow: {
    display: "flex",
    gap: "8px",
    marginTop: "8px",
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

  filterRow: {
    display: "flex",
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

  // status badges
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

  profitTag: {
    color: "#16a34a",
    fontWeight: "700",
  },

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
    padding: "8px 12px",
    borderRadius: "12px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    minWidth: "72px",
  },

  activeNavButton: {
    background: "#1e1b4b",
    border: "none",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: "800",
    padding: "8px 12px",
    borderRadius: "12px",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
    minWidth: "72px",
  },

  navIcon: {
    fontSize: "16px",
    lineHeight: 1,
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

  lockText: {
    margin: "0 0 16px",
    color: "#64748b",
    fontSize: "14px",
  },
};
