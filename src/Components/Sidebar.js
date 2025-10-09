'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { ChevronDownIcon, MagnifyingGlassIcon, FolderIcon } from '@heroicons/react/24/outline';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCollections, setActiveRequest } from '@/app/redux/slices/collectionSlice';
import Skeleton from '@mui/material/Skeleton';
import Box from '@mui/material/Box';
import Styles from './Sidebar.module.css';

const Sidebar = () => {
  const [activeTab, setActiveTab] = useState('Collections');
  const [expandedSections, setExpandedSections] = useState({});
  const [activeId, setActiveId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const dispatch = useDispatch();
  const { data: collectionsRequests, loading, error } = useSelector((state) => state.collections);

  useEffect(() => {
    dispatch(fetchCollections());
  }, [dispatch]);

  // Skeleton Loading Component
  const SkeletonLoader = () => (
    <Box sx={{ padding: '8px 0' }}>
      {/* Render 3 folder sections with nested items */}
      {Array.from(new Array(3)).map((_, folderIndex) => (
        <Box key={folderIndex} sx={{ marginBottom: 3 }}>
          {/* Folder Header */}
          <Box 
            sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              padding: '8px 12px',
              marginBottom: 1
            }}
          >
            <Skeleton 
              variant="circular" 
              width={16} 
              height={16} 
              sx={{ marginRight: 1.5, bgcolor: 'rgba(255, 255, 255, 0.1)' }} 
            />
            <Skeleton 
              variant="text" 
              width={120} 
              height={20} 
              sx={{ bgcolor: 'rgba(255, 255, 255, 0.1)' }} 
            />
            <Box sx={{ flexGrow: 1 }} />
            <Skeleton 
              variant="circular" 
              width={16} 
              height={16} 
              sx={{ bgcolor: 'rgba(255, 255, 255, 0.1)' }} 
            />
          </Box>

          {/* Nested Request Items */}
          {Array.from(new Array(4 + folderIndex)).map((_, itemIndex) => (
            <Box 
              key={itemIndex}
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                padding: '8px 12px 8px 32px',
                marginBottom: 0.5
              }}
            >
              {/* Method Badge Skeleton */}
              <Skeleton 
                variant="rectangular" 
                width={itemIndex % 3 === 0 ? 42 : itemIndex % 3 === 1 ? 38 : 35} 
                height={20} 
                sx={{ 
                  marginRight: 1.5, 
                  borderRadius: '4px',
                  bgcolor: 'rgba(255, 255, 255, 0.1)'
                }} 
              />
              
              {/* Request Name Skeleton */}
              <Skeleton 
                variant="text" 
                width={`${Math.random() * 30 + 50}%`} 
                height={18} 
                sx={{ bgcolor: 'rgba(255, 255, 255, 0.1)' }} 
              />
            </Box>
          ))}
        </Box>
      ))}
    </Box>
  );

  // Search function that filters items and folders
  const searchItems = (items, searchTerm, level = 0, parentKey = '') => {
    if (!items || !Array.isArray(items) || !searchTerm.trim()) return items;

    const lowercaseSearch = searchTerm.toLowerCase();
    
    return items.reduce((filtered, item, index) => {
      const itemKey = `${parentKey}-${item.name || item.id}-${index}`;
      const itemName = (item.name || '').toLowerCase();
      const itemMatches = itemName.includes(lowercaseSearch);

      if (item.item && Array.isArray(item.item)) {
        const filteredChildren = searchItems(item.item, searchTerm, level + 1, itemKey);
        
        if (itemMatches || filteredChildren.length > 0) {
          filtered.push({
            ...item,
            item: filteredChildren
          });
        }
      } else {
        if (itemMatches) {
          filtered.push(item);
        }
      }

      return filtered;
    }, []);
  };

  // Auto-expand sections when searching
  useEffect(() => {
    if (searchTerm.trim()) {
      const expandAllSections = (items, level = 0, parentKey = '') => {
        const sectionsToExpand = {};
        
        if (!items || !Array.isArray(items)) return sectionsToExpand;

        items.forEach((item, index) => {
          const itemKey = `${parentKey}-${item.name || item.id}-${index}`;
          
          if (item.item && Array.isArray(item.item)) {
            sectionsToExpand[itemKey] = true;
            const nestedSections = expandAllSections(item.item, level + 1, itemKey);
            Object.assign(sectionsToExpand, nestedSections);
          }
        });

        return sectionsToExpand;
      };

      const folderSections = collectionsRequests?.collection?.item || [];
      const sectionsToExpand = expandAllSections(folderSections, 0, 'root');
      
      setExpandedSections(prev => ({
        ...prev,
        'root-collection': true,
        ...sectionsToExpand
      }));
    }
  }, [searchTerm, collectionsRequests]);

  // Memoized filtered data
  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) {
      return collectionsRequests?.collection?.item || [];
    }
    
    return searchItems(collectionsRequests?.collection?.item || [], searchTerm, 0, 'root');
  }, [collectionsRequests, searchTerm]);

  // Enhanced recursive extraction function
  const extractRequests = (items, level = 0) => {
    if (!items || !Array.isArray(items)) return [];
    
    return items.flatMap((item) => {
      if (item.item && Array.isArray(item.item)) {
        return extractRequests(item.item, level + 1);
      }
      return {
        request_id: item.id,
        name: item.name,
        method: item.request?.method || 'GET',
        request: item.request,
        level: level
      };
    });
  };

  // Recursive component to render nested folder structure
  const renderNestedItems = (items, level = 0, parentKey = '') => {
    if (!items || !Array.isArray(items)) return null;

    return items.map((item, index) => {
      const itemKey = `${parentKey}-${item.name || item.id}-${index}`;
      
      if (item.item && Array.isArray(item.item)) {
        const hasMatchingName = searchTerm.trim() && 
          (item.name || '').toLowerCase().includes(searchTerm.toLowerCase());
        
        return (
          <div key={itemKey} className={Styles.nestedFolder} style={{ marginLeft: `${level * 20}px` }}>
            <button
              className={`${Styles['section-header']} ${hasMatchingName ? Styles.searchMatch : ''}`}
              onClick={() => toggleSection(itemKey)}
              type="button"
            >
              <span className={Styles['section-icon']}>
                <FolderIcon style={{ width: '16px', height: '16px', color: '#888' }} />
              </span>
              <span className={Styles['section-title']}>
                {highlightSearchTerm(item.name, searchTerm)}
              </span>
              <ChevronDownIcon
                style={{
                  width: '16px',
                  height: '16px',
                  color: '#888',
                  transform: expandedSections[itemKey] ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease'
                }}
              />
            </button>
            
            {expandedSections[itemKey] && (
              <div className={Styles['section-content']}>
                {renderNestedItems(item.item, level + 1, itemKey)}
              </div>
            )}
          </div>
        );
      } else {
        const isActive = activeId === item.id;
        const hasMatchingName = searchTerm.trim() && 
          (item.name || '').toLowerCase().includes(searchTerm.toLowerCase());
        
        return (
          <div
            key={itemKey}
            className={`${Styles['menu-item']} ${isActive ? Styles.active : ''} ${hasMatchingName ? Styles.searchMatch : ''}`}
            onClick={() => handleActivate({
              request_id: item.id,
              name: item.name,
              method: item.request?.method || 'GET',
              request: item.request
            })}
            style={{ marginLeft: `${(level + 1) * 20}px` }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleActivate({
                  request_id: item.id,
                  name: item.name,
                  method: item.request?.method || 'GET',
                  request: item.request
                });
              }
            }}
            aria-current={isActive ? 'true' : undefined}
            title={item.name}
          >
            <span className={`${Styles['method-badge']} ${Styles[`${(item.request?.method || 'GET').toLowerCase()}-badge`]}`}>
              {item.request?.method || 'GET'}
            </span>
            <span className={Styles['request-name']}>
              {highlightSearchTerm(item.name, searchTerm)}
            </span>
          </div>
        );
      }
    });
  };

  // Function to highlight search terms
  const highlightSearchTerm = (text, searchTerm) => {
    if (!searchTerm.trim() || !text) return text;

    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, index) => (
      regex.test(part) ? (
        <mark key={index} className={Styles.highlight}>{part}</mark>
      ) : part
    ));
  };

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleActivate = (req) => {
    setActiveId(req.request_id);
    dispatch(setActiveRequest(req));
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  return (
    <div className={Styles.sidebar}>
      <div className={Styles['search-container']}>
        <input
          type="text"
          placeholder="Search collections..."
          className={Styles['search-input']}
          value={searchTerm}
          onChange={handleSearchChange}
        />
        {searchTerm && (
          <button
            className={Styles['clear-search']}
            onClick={clearSearch}
            type="button"
            title="Clear search"
          >
            ×
          </button>
        )}
      </div>

      <div className={Styles['sections-container']}>
        {loading && <SkeletonLoader />}
        {error && <p>Error: {error}</p>}
        {!loading && !error && (
          <>
            {searchTerm.trim() && filteredData.length === 0 ? (
              <div className={Styles['no-results']}>
                <p>No results found for "{searchTerm}"</p>
              </div>
            ) : (
              <div className={Styles.section}>
                <button
                  className={Styles['section-header']}
                  onClick={() => toggleSection('root-collection')}
                  type="button"
                >
                  <span className={Styles['section-icon']}>
                    <FolderIcon style={{ width: '16px', height: '16px', color: '#888' }} />
                  </span>
                  <span className={Styles['section-title']}>
                    {collectionsRequests?.collection?.info?.name || 'Collection'}
                    {searchTerm.trim() && (
                      <span className={Styles['search-results-count']}>
                        ({filteredData .length} result{filteredData.length !== 1 ? 's' : ''})
                      </span>
                    )}
                  </span>
                  <ChevronDownIcon
                    style={{
                      width: '16px',
                      height: '16px',
                      color: '#888',
                      transform: expandedSections['root-collection'] ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease'
                    }}
                  />
                </button>

                {expandedSections['root-collection'] && (
                  <div className={Styles['section-content']}>
                    {renderNestedItems(filteredData, 0, 'root')}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
