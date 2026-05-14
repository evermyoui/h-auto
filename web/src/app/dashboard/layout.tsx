'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/auth';
import {
  Leaf, LayoutDashboard, Bell, LogOut,
  FlaskConical, BarChart2, MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return null;

  if (user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100 p-6">
        <div className="bg-white rounded-2xl shadow-lg p-10 max-w-sm w-full text-center space-y-4">
          <div className="flex justify-center">
            <div className="p-3 bg-green-600 rounded-xl">
              <Leaf className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-xl font-bold">Admin portal only</h1>
          <p className="text-muted-foreground text-sm">
            This web dashboard is for administrators.<br />
            Student farmers should use the <span className="font-medium text-green-700">H-Auto mobile app</span>.
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => { localStorage.clear(); window.location.href = '/login'; }}
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">

      {/* Sidebar — icon-only on mobile, full on md+ */}
      <aside className="flex flex-col bg-white border-r shrink-0 w-14 md:w-60">
        <div className="flex items-center justify-center md:justify-start gap-2.5 p-3 md:p-5">
          <div className="p-2 bg-green-600 rounded-lg shrink-0">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="hidden md:block font-bold text-lg">H-Auto</span>
        </div>
        <Separator />

        <nav className="flex-1 p-2 md:p-3 space-y-1">
          <NavItem href="/dashboard"           icon={<LayoutDashboard className="h-4 w-4" />} label="Dashboard" />
          <NavItem href="/dashboard/analytics" icon={<BarChart2 className="h-4 w-4" />}       label="Analytics" />
          <NavItem href="/dashboard/plots"     icon={<MapPin className="h-4 w-4" />}           label="Plots" />
          <NavItem href="/dashboard/alerts"    icon={<Bell className="h-4 w-4" />}             label="Alerts" />
          <NavItem href="/dashboard/crops"     icon={<FlaskConical className="h-4 w-4" />}     label="Crops" />
        </nav>

        <Separator />
        <div className="p-2 md:p-3">
          <div className="hidden md:block px-3 py-2 text-sm text-muted-foreground truncate">{user.name}</div>
          <Button
            variant="ghost"
            className="w-full justify-center md:justify-start text-red-500 hover:text-red-600 hover:bg-red-50 px-2 md:px-3"
            onClick={logout}
          >
            <LogOut className="h-4 w-4 md:mr-2 shrink-0" />
            <span className="hidden md:inline">Sign out</span>
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden min-w-0">
        {children}
      </main>
    </div>
  );
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-center md:justify-start gap-3 px-2 md:px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-green-50 hover:text-green-700 transition-colors"
      title={label}
    >
      <span className="shrink-0">{icon}</span>
      <span className="hidden md:inline">{label}</span>
    </Link>
  );
}
