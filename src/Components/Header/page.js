// components/Header.js
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  EllipsisVerticalIcon,
  ChevronRightIcon,
  UserCircleIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline';
import styles from './Header.module.css';
import Image from 'next/image';
import EnvironmentVariablesModal from '../EnvironmentVariablesModal/page';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEnvModalOpen, setIsEnvModalOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoClick = () => {
    //console.log('Navigate to home');
  };

  const handleWorkspaceClick = () => {
    //console.log('Navigate to workspace');
  };

  const handleMenuToggle = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleMenuItemClick = (action) => {
    //console.log(`Menu action: ${action}`);
    setIsMenuOpen(false);
  };

  const handleAvatarClick = () => {
    //console.log('User profile clicked');
  };

  // Handler for Development badge click
  const handleDevelopmentClick = () => {
    setIsEnvModalOpen(true);
  };

  return (
    <>
      <nav className={styles.navbar}>
        {/* Left Section */}
        <div className={styles.leftSection}>
          {/* Logo */}
          <div 
            className={styles.logo}
            onClick={handleLogoClick}
          >
            <Image
              src="/Reqtra_logo.svg"
              width={120}
              height={20}
              alt="Logo"
            />
          </div>

          {/* Breadcrumb */}
          <div className={styles.breadcrumbContainer}>
            <span 
              className={styles.breadcrumbItem}
              onClick={handleWorkspaceClick}
            >
              {/*  */}
            </span>
          </div>
        </div>

        {/* Right Section */}
        <div className={styles.rightSection}>
          {/* Environment Badge - Now Clickable */}
          <div 
            className={styles.environmentBadge}
            onClick={handleDevelopmentClick}
            style={{ cursor: 'pointer' }}
            title="Click to configure environment variables"
          >
            Development
          </div>

          {/* User Section */}
          <div className={styles.userSection}>
            <span className={styles.userName}>Admin</span>
            
            {/* User Avatar */}
            <div 
              className={styles.userAvatar}
              onClick={handleAvatarClick}
            >
              A
            </div>

            {/* Menu Button */}
            <div style={{ position: 'relative' }} ref={menuRef}>
              <button 
                className={styles.menuButton}
                onClick={handleMenuToggle}
              >
                <EllipsisVerticalIcon className={styles.menuIcon} />
              </button>

              {/* Dropdown Menu */}
              {isMenuOpen && (
                <div className={styles.dropdown}>
                  <button 
                    className={styles.dropdownItem}
                    onClick={() => handleMenuItemClick('profile')}
                  >
                    <UserCircleIcon style={{ width: '16px', height: '16px', marginRight: '8px', display: 'inline' }} />
                    Profile
                  </button>
                  <button 
                    className={styles.dropdownItem}
                    onClick={() => handleMenuItemClick('settings')}
                  >
                    <Cog6ToothIcon style={{ width: '16px', height: '16px', marginRight: '8px', display: 'inline' }} />
                    Settings
                  </button>
                  <div className={styles.dropdownSeparator}></div>
                  <button 
                    className={styles.dropdownItem}
                    onClick={() => handleMenuItemClick('logout')}
                  >
                    <ArrowRightOnRectangleIcon style={{ width: '16px', height: '16px', marginRight: '8px', display: 'inline' }} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Environment Variables Modal */}
      <EnvironmentVariablesModal
        isOpen={isEnvModalOpen}
        onClose={() => setIsEnvModalOpen(false)}
        environment="dev"
      />
    </>
  );
};

export default Header;
