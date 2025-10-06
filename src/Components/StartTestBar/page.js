'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  PlusIcon, 
  ChevronDownIcon, 
  PlayIcon,
  BookmarkIcon,
  ClockIcon,
  EllipsisHorizontalIcon
} from '@heroicons/react/24/outline';
import styles from './StartTestBar.module.css';

const StartTestBar = () => {
  const [method, setMethod] = useState('POST');
  const [url, setUrl] = useState('https://dapi.egrowthengine.com/v1/auth/signin');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef(null);

  const methods = [
    { name: 'GET', color: 'Get' },
    { name: 'POST', color: 'Post' },
    { name: 'PUT', color: 'Put' },
    { name: 'DELETE', color: 'Delete' },
    { name: 'PATCH', color: 'Put' },
    { name: 'HEAD', color: 'Get' },
    { name: 'OPTIONS', color: 'Get' }
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getMethodClass = (methodName) => {
    const methodLower = methodName.toLowerCase();
    switch (methodLower) {
      case 'get':
      case 'head':
      case 'options':
        return styles.methodBtnGet;
      case 'post':
        return styles.methodBtnPost;
      case 'put':
      case 'patch':
        return styles.methodBtnPut;
      case 'delete':
        return styles.methodBtnDelete;
      default:
        return styles.methodBtn;
    }
  };

  const handleMethodSelect = (selectedMethod) => {
    setMethod(selectedMethod);
    setIsDropdownOpen(false);
  };

  const handleRun = async () => {
    if (!url.trim()) return;
    
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      //console.log(`${method} request to: ${url}`);
    } catch (error) {
      //console.error('Request failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewRequest = () => {
    setUrl('');
    setMethod('GET');
    //console.log('New request created');
  };

  const handleSave = () => {
    //console.log('Request saved');
  };

  const handleHistory = () => {
    //console.log('Request history opened');
  };

  const handleMore = () => {
    //console.log('More options opened');
  };

  return (
    <div className={styles.requestContainer}>
      {/* New Request Button */}
      <button 
        className={styles.newRequestBtn}
        onClick={handleNewRequest}
      >
        <PlusIcon className={styles.plusIcon} />
        New Request
      </button>

      {/* Method Selector */}
      <div className={styles.methodSelector} ref={dropdownRef}>
        <button 
          className={`${styles.methodBtn} ${getMethodClass(method)}`}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        >
          {method}
          <ChevronDownIcon className={styles.chevronIcon} />
        </button>
        
        {isDropdownOpen && (
          <div className={styles.dropdown}>
            {methods.map((methodOption) => (
              <button
                key={methodOption.name}
                className={styles.dropdownItem}
                onClick={() => handleMethodSelect(methodOption.name)}
              >
                {methodOption.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* URL Input */}
      <div className={styles.urlInputContainer}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter request URL..."
          className={styles.urlInput}
        />
      </div>

      {/* Action Buttons */}
      <div className={styles.actionButtons}>
        {/* Run Button */}
        <button 
          className={styles.runBtn}
          onClick={handleRun}
          disabled={isLoading || !url.trim()}
        >
          <PlayIcon className={styles.playIcon} />
          {isLoading ? 'Running...' : 'Run'}
        </button>

        {/* Save Button */}
        <button 
          className={`${styles.iconBtn} ${styles.saveBtn}`}
          onClick={handleSave}
          title="Save Request"
        >
          <BookmarkIcon className={`${styles.actionIcon} ${styles.saveIcon}`} />
        </button>

        {/* History Button */}
        <button 
          className={`${styles.iconBtn} ${styles.historyBtn}`}
          onClick={handleHistory}
          title="Request History"
        >
          <ClockIcon className={`${styles.actionIcon} ${styles.historyIcon}`} />
        </button>

        {/* More Options Button */}
        <button 
          className={`${styles.iconBtn} ${styles.moreBtn}`}
          onClick={handleMore}
          title="More Options"
        >
          <EllipsisHorizontalIcon className={`${styles.actionIcon} ${styles.moreIcon}`} />
        </button>
      </div>
    </div>
  );
};

export default StartTestBar;
