'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/auth';
import { Leaf, LayoutDashboard, Bell, LogOut, FlaskConical, BarChart2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return null;

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r flex flex-col">
        <div className="p-5 flex items-center gap-2.5">
          <div className="p-2 bg-green-600 rounded-lg">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg">H-Auto</span>
        </div>
        <Separator />

        <nav className="flex-1 p-3 space-y-1">
          <NavItem href="/dashboard"            icon={<LayoutDashboard className="h-4 w-4" />} label="Dashboard" />
          <NavItem href="/dashboard/analytics"  icon={<BarChart2 className="h-4 w-4" />}       label="Analytics" />
          <NavItem href="/dashboard/plots"      icon={<MapPin className="h-4 w-4" />}           label="Plots" />
          <NavItem href="/dashboard/alerts"     icon={<Bell className="h-4 w-4" />}             label="Alerts" />
          <NavItem href="/dashboard/crops"      icon={<FlaskConical className="h-4 w-4" />}     label="Crops" />
        </nav>

        <Separator />
        <div className="p-3">
          <div className="px-3 py-2 text-sm text-muted-foreground truncate">{user.name}</div>
          <Button
            variant="ghost"
            className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={logout}
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-green-50 hover:text-green-700 transition-colors"
    >
      {icon} {label}
    </Link>
  );
}
