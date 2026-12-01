import React, { useState, useEffect, useCallback } from 'react';
import {
  Server,
  Image as ImageIcon,
  BarChart3,
  Settings,
  ServerOff,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Building2,
  AlertTriangle,
  ArrowLeft,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import Navbar from './components/Navbar';
import KpiStrip from './components/KpiStrip';
import NodeCard from './components/NodeCard';
import LiveSnapshotModal from './components/LiveSnapshotModal';
import RemoteConfigModal from './components/RemoteConfigModal';
import EvidenceVault from './components/EvidenceVault';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import LoginView from './components/LoginView';
import AdminLoginView from './components/AdminLoginView';
import HotelsManagerView from './components/HotelsManagerView';
import { api } from './services/api';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';

const RESERVED_PATHS = new Set(['', 'login', 'admin', 'admin/login', 'evidence', 'analytics', 'settings', 'nodes']);

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Multi-Tenancy & Routing State
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [currentHotelPortal, setCurrentHotelPortal] = useState(null);
  const [hotelNotFound, setHotelNotFound] = useState(false);
  const [hotels, setHotels] = useState([]);
  const [selectedHotelId, setSelectedHotelId] = useState('all');

  // Navigation tab
  const [activeTab, setActiveTab] = useState('nodes');

  // Dashboard Data
  const [overview, setOverview] = useState({});
  const [nodes, setNodes] = useState([]);
  const [analytics, setAnalytics] = useState({});

  // Modals
  const [snapshotNode, setSnapshotNode] = useState(null);
  const [configNode, setConfigNode] = useState(null);

  const isAdminRoute = currentPath === '/admin' || currentPath.startsWith('/admin/');

  // Detect vanity URL (e.g. /grand-hotel or /ritz-carlton)
  const resolveVanityRoute = useCallback(async () => {
    const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    setCurrentPath(window.location.pathname);

    if (rawPath && !RESERVED_PATHS.has(rawPath.toLowerCase())) {
      try {
        const res = await api.getPublicHotel(rawPath);
        if (res.exists && res.hotel) {
          setCurrentHotelPortal(res.hotel);
          setSelectedHotelId(res.hotel.id);
          setHotelNotFound(false);
          return res.hotel;
        } else {
          setHotelNotFound(true);
        }
      } catch {
        setHotelNotFound(true);
      }
    } else {
      setCurrentHotelPortal(null);
      setHotelNotFound(false);
    }
    return null;
  }, []);

  // Check auth session & route on load
  useEffect(() => {
    const init = async () => {
      try {
        const [me, portal] = await Promise.all([
          api.getMe().catch(() => null),
          resolveVanityRoute(),
        ]);

        if (me && me.user) {
          setCurrentUser(me);
          if (me.is_superadmin) {
            setActiveTab('hotels');
            if (!window.location.pathname.startsWith('/admin')) {
              window.history.replaceState({}, '', '/admin');
              setCurrentPath('/admin');
            }
          } else {
            setActiveTab('nodes');
            const targetSlug = me.slug || portal?.slug;
            if (targetSlug) {
              const targetPath = `/${targetSlug}`;
              if (window.location.pathname !== targetPath) {
                window.history.replaceState({}, '', targetPath);
                setCurrentPath(targetPath);
              }
              if (!portal || portal.slug !== targetSlug) {
                try {
                  const hRes = await api.getPublicHotel(targetSlug);
                  if (hRes.exists && hRes.hotel) {
                    setCurrentHotelPortal(hRes.hotel);
                    setSelectedHotelId(hRes.hotel.id);
                    setHotelNotFound(false);
                  }
                } catch (e) {
                  console.error('Failed to load hotel portal on init:', e);
                }
              }
            }
          }
        }
      } finally {
        setAuthChecking(false);
      }
    };
    init();

    const handlePopState = () => resolveVanityRoute();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [resolveVanityRoute]);

  // Load list of hotels for Superadmin
  const loadHotels = useCallback(async () => {
    if (!currentUser?.is_superadmin) return;
    try {
      const data = await api.getHotels();
      setHotels(data || []);
    } catch (e) {
      console.error('Failed to load hotels list', e);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser?.is_superadmin) {
      loadHotels();
    }
  }, [currentUser, loadHotels]);

  // Fetch dashboard data for Hotel Owner (Hotel Tenants only)
  const refreshData = useCallback(async () => {
    if (!currentUser || currentUser.is_superadmin) return;
    try {
      const [ov, nd] = await Promise.all([
        api.getOverview(),
        api.getNodes(),
      ]);
      setOverview(ov || {});
      setNodes(nd || []);
    } catch (e) {
      console.error('Data poll error', e);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.is_superadmin) {
      loadHotels();
      const interval = setInterval(loadHotels, 5000);
      return () => clearInterval(interval);
    } else {
      refreshData();
      api.getAnalytics().then(setAnalytics).catch(console.error);
      const interval = setInterval(refreshData, 5000);
      return () => clearInterval(interval);
    }
  }, [currentUser, refreshData, loadHotels]);

  const handleLogout = async () => {
    try {
      await api.logout();
      toast.success('Signed out successfully');
    } finally {
      setCurrentUser(null);
    }
  };

  const handleDeleteNode = async (edgeId) => {
    if (!window.confirm(`Are you sure you want to deregister node ${edgeId}?`)) return;
    try {
      await api.deleteNode(edgeId);
      toast.success(`Node ${edgeId} deregistered successfully`);
      refreshData();
      if (currentUser?.is_superadmin) loadHotels();
    } catch (e) {
      toast.error(e.message || 'Failed to deregister node');
    }
  };

  const handleApproveNode = async (identifier) => {
    try {
      await api.approveEnrollment(identifier);
      toast.success('Node approved and enrolled successfully');
      refreshData();
      if (currentUser?.is_superadmin) loadHotels();
    } catch (e) {
      toast.error(`Approval error: ${e.message}`);
    }
  };

  const handleTriggerSync = async (node) => {
    try {
      const result = await api.triggerSync(node.id);
      toast.success(result.message || 'Sync requested successfully');
      refreshData();
    } catch (e) {
      toast.error(e.message || 'Failed to trigger sync');
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-background p-8 space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // 1. Separate Admin Login (/admin/login or /admin when unauthenticated)
  if (isAdminRoute && !currentUser) {
    return (
      <AdminLoginView
        onLoginSuccess={(res) => {
          setCurrentUser(res);
          setActiveTab('hotels');
          if (!window.location.pathname.startsWith('/admin')) {
            window.history.pushState({}, '', '/admin');
            setCurrentPath('/admin');
          }
        }}
      />
    );
  }

  // 2. 404: Vanity hotel URL not found
  if (hotelNotFound) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-lg bg-muted border border-border flex items-center justify-center mx-auto text-muted-foreground">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Hotel Endpoint Not Found</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            The endpoint <span className="font-medium text-foreground">{window.location.pathname}</span> does not match any registered hotel organization.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <Button asChild>
              <a href="/">
                <ArrowLeft className="h-4 w-4" />
                <span>Hotel Portal Sign In</span>
              </a>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 3. Normal Hotel Login Page (at / or /login)
  if (!currentUser) {
    return (
      <LoginView
        hotel={currentHotelPortal}
        onLoginSuccess={async (res) => {
          setCurrentUser(res);
          if (res.is_superadmin) {
            setActiveTab('hotels');
            window.history.pushState({}, '', '/admin');
            setCurrentPath('/admin');
          } else {
            setActiveTab('nodes');
            const targetSlug = res.slug || (currentHotelPortal ? currentHotelPortal.slug : null);
            if (targetSlug) {
              const targetPath = `/${targetSlug}`;
              window.history.pushState({}, '', targetPath);
              setCurrentPath(targetPath);
              if (!currentHotelPortal || currentHotelPortal.slug !== targetSlug) {
                try {
                  const hRes = await api.getPublicHotel(targetSlug);
                  if (hRes.exists && hRes.hotel) {
                    setCurrentHotelPortal(hRes.hotel);
                    setSelectedHotelId(hRes.hotel.id);
                    setHotelNotFound(false);
                  }
                } catch (e) {
                  console.error('Failed to load hotel portal on login:', e);
                }
              }
            }
          }
        }}
      />
    );
  }

  // 4. Access Denied: Hotel owner trying to access Operator Console (/admin)
  if (isAdminRoute && !currentUser.is_superadmin) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">Platform Operator Console Restricted</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You are signed in as a hotel owner (<span className="font-medium text-foreground">{currentUser.user}</span>). The operator console is reserved for the Service Provider.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <Button asChild>
              <a href="/">Go to My Hotel Dashboard</a>
            </Button>
            <Button variant="secondary" onClick={handleLogout}>
              Sign Out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 5. Access Denied: Admin MUST NOT have endpoint access to client hotels
  if (currentHotelPortal && currentUser.is_superadmin) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-lg bg-muted border border-border flex items-center justify-center mx-auto text-muted-foreground">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">Hotel Endpoint Access Restricted</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            You are signed in as the Platform Operator (<span className="font-medium text-foreground">{currentUser.user}</span>).
            Platform operators manage hotel accounts from the Operator Console (<span className="font-medium text-foreground">/admin</span>) and cannot access client surveillance feeds directly.
          </p>
          <div className="p-3.5 rounded-lg bg-muted/50 border border-border text-left text-xs space-y-1.5">
            <div className="text-foreground font-medium flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span>{currentHotelPortal.name} Client Portal</span>
            </div>
            <div className="text-muted-foreground">
              To manage this hotel&apos;s branches, cameras, and pairing PINs, sign in with this hotel&apos;s owner account:
            </div>
            <div className="text-xs bg-background p-2.5 rounded-md border border-border text-muted-foreground">
              Username: <span className="text-foreground font-medium">{currentHotelPortal.slug}</span><br />
              Default Password: <span className="text-foreground font-medium">grand123</span> <span>(or set in /admin)</span>
            </div>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <Button onClick={handleLogout} className="w-full sm:w-auto">
              <LogOut className="h-4 w-4" />
              <span>Switch to Hotel Login</span>
            </Button>
            <Button variant="outline" asChild className="w-full sm:w-auto">
              <a href="/admin">Operator Console (/admin)</a>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 6. Access Denied: Logged into hotel A, but browsing hotel B's vanity link
  const isUnauthorizedTenant =
    currentHotelPortal &&
    !currentUser.is_superadmin &&
    currentUser.owner_id !== currentHotelPortal.id;

  if (isUnauthorizedTenant) {
    return (
      <div className="min-h-screen bg-[#0f0f12] text-zinc-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center space-y-4 shadow-2xl">
          <div className="h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-white">Access Denied for this Hotel</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            You are signed in as <code className="text-emerald-400">{currentUser.user}</code>, which belongs to another organization. You do not have permission to view <strong className="text-white">{currentHotelPortal.name}</strong>.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <Button
              variant="outline"
              onClick={handleLogout}
              className="flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out &amp; Switch Account</span>
            </Button>
            <Button
              variant="default"
              asChild
            >
              <a href="/">My Dashboard</a>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const hotelNames = Array.from(new Set(nodes.map((n) => n.hotel_name).filter(Boolean)));

  return (
    <TooltipProvider delayDuration={200}>
      <div className="bg-background text-foreground min-h-screen flex flex-col selection:bg-primary selection:text-primary-foreground">
      {/* Main Navbar */}
      <Navbar
        overview={overview}
        user={currentUser}
        onLogout={handleLogout}
        hotels={hotels}
        currentHotel={currentHotelPortal}
      />

      {/* Secondary Tab Bar — Responsive segmented control */}
      <div className="border-b border-border bg-background/80 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
        <Tabs
          value={activeTab === 'hotels' && !currentUser.is_superadmin ? 'nodes' : activeTab}
          onValueChange={(val) => {
            setActiveTab(val);
            if (val === 'analytics') {
              api.getAnalytics().then(setAnalytics).catch(console.error);
            }
          }}
          className="w-full sm:w-auto min-w-0"
        >
          <TabsList className={`w-full sm:w-auto grid ${currentUser.is_superadmin ? 'grid-cols-2' : 'grid-cols-3'} sm:inline-flex`}>
            {currentUser.is_superadmin ? (
              <>
                <TabsTrigger value="hotels" className="gap-1.5 md:gap-2 px-2.5 md:px-3">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="md:hidden">Hotels</span>
                  <span className="hidden md:inline">Hotels &amp; Endpoints</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="gap-1.5 md:gap-2 px-2.5 md:px-3">
                  <Settings className="h-3.5 w-3.5 shrink-0" />
                  <span className="md:hidden">Settings</span>
                  <span className="hidden md:inline">Platform Settings &amp; SMTP</span>
                </TabsTrigger>
              </>
            ) : (
              <>
                <TabsTrigger value="nodes" className="gap-1.5 md:gap-2 px-2.5 md:px-3">
                  <Server className="h-3.5 w-3.5 shrink-0" />
                  <span className="md:hidden">Branches</span>
                  <span className="hidden md:inline">
                    {currentHotelPortal ? `${currentHotelPortal.name} Branches` : 'Edge Kitchen Nodes'}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="evidence" className="gap-1.5 md:gap-2 px-2.5 md:px-3">
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="md:hidden">Evidence</span>
                  <span className="hidden md:inline">Evidence Vault</span>
                </TabsTrigger>
                <TabsTrigger value="analytics" className="gap-1.5 md:gap-2 px-2.5 md:px-3">
                  <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                  <span className="md:hidden">Analytics</span>
                  <span className="hidden md:inline">Compliance &amp; Analytics</span>
                </TabsTrigger>
              </>
            )}
          </TabsList>
        </Tabs>

        {!currentUser.is_superadmin && (
          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="sm" asChild>
              <a href="/api/fleet/export/csv" download>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span className="md:hidden">CSV</span>
                <span className="hidden md:inline">Export CSV</span>
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/api/fleet/export/bundle" download title="Download CSV + violation snapshots ZIP">
                <FolderArchive className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Evidence ZIP</span>
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/api/fleet/export/pdf" target="_blank" rel="noopener noreferrer">
                <FileText className="h-3.5 w-3.5" />
                <span className="hidden md:inline">PDF</span>
              </a>
            </Button>
          </div>
        )}
      </div>

      {/* KPI Metric Strip (Hotel Owners Only) */}
      {!currentUser.is_superadmin && <KpiStrip overview={overview} />}

      {/* Main Tab Content */}
      <main className="flex-1 p-3 sm:p-6 overflow-y-auto">
        {currentUser.is_superadmin ? (
          <>
            {activeTab === 'settings' ? (
              <SettingsView />
            ) : (
              <HotelsManagerView
                hotels={hotels}
                onRefresh={loadHotels}
              />
            )}
          </>
        ) : (
          <>
            {/* Nodes Grid */}
            {activeTab === 'nodes' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
                      {currentHotelPortal
                        ? `${currentHotelPortal.name} — Kitchen Branches`
                        : 'Deployed Hotel Edge Devices'}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      {currentHotelPortal
                        ? `Live camera feeds, telemetry, and remote management for ${currentHotelPortal.name}`
                        : 'Live health, telemetry, and remote management across your kitchens'}
                    </p>
                  </div>
                  <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                    <Button variant="outline" size="xs" asChild>
                      <a href="/api/fleet/export/csv" download>
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>CSV</span>
                      </a>
                    </Button>
                    <Button variant="outline" size="xs" asChild>
                      <a href="/api/fleet/export/bundle" download>
                        <FolderArchive className="h-3.5 w-3.5" />
                        <span>ZIP</span>
                      </a>
                    </Button>
                    <Button variant="outline" size="xs" asChild>
                      <a href="/api/fleet/export/pdf" target="_blank" rel="noopener noreferrer">
                        <FileText className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </a>
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {nodes.length === 0 ? (
                    <Card className="col-span-full py-16 text-center items-center justify-center border-dashed">
                      <ServerOff className="h-9 w-9 text-muted-foreground mx-auto mb-2" />
                      <div className="text-sm font-semibold text-foreground">
                        No Edge Devices Registered Yet
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                        When you connect a kitchen appliance using your hotel endpoint and pairing PIN, it will appear here.
                      </p>
                    </Card>
                  ) : (
                    nodes.map((node) => (
                      <NodeCard
                        key={node.id}
                        node={node}
                        onApprove={handleApproveNode}
                        onRequestSnapshot={(n) => setSnapshotNode(n)}
                        onTriggerSync={handleTriggerSync}
                        onOpenConfig={(n) => setConfigNode(n)}
                        onDelete={handleDeleteNode}
                      />
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Evidence Vault */}
            {activeTab === 'evidence' && (
              <EvidenceVault
                hotels={hotelNames}
                onViolationsChanged={refreshData}
                ownerId={currentUser?.owner_id}
              />
            )}

            {/* Analytics */}
            {activeTab === 'analytics' && (
              <AnalyticsView analytics={analytics} />
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <LiveSnapshotModal
        isOpen={Boolean(snapshotNode)}
        node={snapshotNode}
        onClose={() => setSnapshotNode(null)}
      />

      <RemoteConfigModal
        isOpen={Boolean(configNode)}
        node={configNode}
        onClose={() => setConfigNode(null)}
        onSuccess={refreshData}
      />
    </div>
    </TooltipProvider>
  );
}
