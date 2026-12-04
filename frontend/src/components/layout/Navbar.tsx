import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  Building2,
  FileText,
  BookOpen,
  BookmarkCheck,
  ShieldAlert,
  PlusCircle,
  Menu,
  X,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { VerificationModal } from '@/features/authentication/VerificationModal';

export const Navbar: React.FC = () => {
  const { currentUser, role, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'Companies', path: '/companies', icon: <Building2 className="w-4 h-4" /> },
    { label: 'Interview Experiences', path: '/experiences', icon: <FileText className="w-4 h-4" /> },
    { label: 'Resources', path: '/resources', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Workspace', path: '/workspace', icon: <BookmarkCheck className="w-4 h-4" /> },
  ];

  const isModeratorOrAdmin = role === 'MODERATOR' || role === 'ADMINISTRATOR';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-md bg-brand-600 flex items-center justify-center text-white group-hover:bg-brand-700 transition-colors">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-navy-800 tracking-tight">CampusPrep</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-navy-800 border border-slate-200">
                  DAU
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
              {navLinks.map((link) => {
                const isActive = location.pathname.startsWith(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-50 text-brand-700 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {link.icon}
                    <span>{link.label}</span>
                  </Link>
                );
              })}

              {isModeratorOrAdmin && (
                <Link
                  to="/moderation"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-colors ${
                    location.pathname.startsWith('/moderation')
                      ? 'bg-amber-50 text-amber-900 font-semibold'
                      : 'text-amber-800 hover:bg-amber-50/70'
                  }`}
                  aria-current={location.pathname.startsWith('/moderation') ? 'page' : undefined}
                >
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>Moderation</span>
                </Link>
              )}
            </nav>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-2.5">
              <Link
                to="/contribute"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Contribute</span>
              </Link>

              {currentUser ? (
                <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                  {!currentUser.is_verified_contributor && (
                    <button
                      type="button"
                      onClick={() => setIsVerificationModalOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verify @dau.ac.in</span>
                    </button>
                  )}
                  <Link
                    to="/profile"
                    className="text-xs font-medium text-slate-700 hover:text-brand-700 max-w-[140px] truncate"
                    title="View My Profile"
                  >
                    {currentUser.stablePseudonym}
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {navLinks.map((link) => {
              const isActive = location.pathname.startsWith(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </Link>
              );
            })}

            {isModeratorOrAdmin && (
              <Link
                to="/moderation"
                className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium text-amber-800 hover:bg-amber-50"
              >
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Moderation</span>
              </Link>
            )}

            <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between gap-2">
              <Link
                to="/contribute"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Contribute</span>
              </Link>
              {currentUser ? (
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center px-3 py-2 rounded-md text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <VerificationModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
      />
    </>
  );
};
