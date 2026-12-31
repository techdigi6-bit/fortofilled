import React, { useState } from 'react';
import { SalesProvider, useSales } from './context/SalesContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { OverviewView } from './components/dashboard/OverviewView';
import { TrendsDeepDiveView } from './components/trends/TrendsDeepDiveView';
import { OrdersView } from './components/orders/OrdersView';
import { CustomersView } from './components/customers/CustomersView';
import { TargetPerformanceView } from './components/targets/TargetPerformanceView';
import { OrderDetailModal } from './components/orders/OrderDetailModal';
import { CustomerDetailDrawer } from './components/customers/CustomerDetailDrawer';
import { CreateOrderModal } from './components/orders/CreateOrderModal';
import { CommandBar } from './components/widgets/CommandBar';
import { PipAssistant } from './components/widgets/PipAssistant';

const DashboardContent: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const {
    activeTab,
    selectedOrder,
    setSelectedOrder,
    selectedCustomer,
    setSelectedCustomer,
    isCreateOrderOpen,
    setIsCreateOrderOpen,
  } = useSales();

  const renderActiveView = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewView />;
      case 'trends':
        return <TrendsDeepDiveView />;
      case 'orders':
        return <OrdersView />;
      case 'customers':
        return <CustomersView />;
      case 'targets':
        return <TargetPerformanceView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="min-h-screen flex" style={{ color: 'var(--color-ink)' }}>
      {/* Floating Left Glass Dock */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
      />

      {/* Main Content Area offset for floating dock (64px + 12px left + 12px gap) */}
      <div className="flex-1 lg:pl-[88px] flex flex-col min-w-0 min-h-screen">
        <Header onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

        <main
          key={activeTab}
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto anim-fade-in"
        >
          {renderActiveView()}
        </main>
      </div>

      {/* Modals & Drawers */}
      <OrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      <CustomerDetailDrawer
        customer={selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
      />

      <CreateOrderModal
        isOpen={isCreateOrderOpen}
        onClose={() => setIsCreateOrderOpen(false)}
      />

      {/* Faivra Command Bar (Ctrl+K) & Pip AI Assistant (Ctrl+J) */}
      <CommandBar />
      <PipAssistant />
    </div>
  );
};

export default function App() {
  return (
    <SalesProvider>
      <DashboardContent />
    </SalesProvider>
  );
}
