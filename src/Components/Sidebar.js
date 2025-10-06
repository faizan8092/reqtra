'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { ChevronDownIcon, MagnifyingGlassIcon, FolderIcon } from '@heroicons/react/24/outline';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCollections, setActiveRequest } from '@/app/redux/slices/collectionSlice';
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

  // Search function that filters items and folders
  const searchItems = (items, searchTerm, level = 0, parentKey = '') => {
    if (!items || !Array.isArray(items) || !searchTerm.trim()) return items;

    const lowercaseSearch = searchTerm.toLowerCase();
    
    return items.reduce((filtered, item, index) => {
      const itemKey = `${parentKey}-${item.name || item.id}-${index}`;
      const itemName = (item.name || '').toLowerCase();
      const itemMatches = itemName.includes(lowercaseSearch);

      if (item.item && Array.isArray(item.item)) {
        // This is a folder
        const filteredChildren = searchItems(item.item, searchTerm, level + 1, itemKey);
        
        // Include folder if it matches or has matching children
        if (itemMatches || filteredChildren.length > 0) {
          filtered.push({
            ...item,
            item: filteredChildren
          });
        }
      } else {
        // This is a request/item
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
            // Recursively expand nested folders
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
        // This is a folder - recursively extract its contents
        return extractRequests(item.item, level + 1);
      }
      // This is a leaf request
      return {
        request_id: item.id,
        name: item.name,
        method: item.request?.method || 'GET',
        request: item.request,
        level: level // Track nesting level for styling
      };
    });
  };

  // Recursive component to render nested folder structure
  const renderNestedItems = (items, level = 0, parentKey = '') => {
    if (!items || !Array.isArray(items)) return null;

    return items.map((item, index) => {
      const itemKey = `${parentKey}-${item.name || item.id}-${index}`;
      
      if (item.item && Array.isArray(item.item)) {
        // This is a folder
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
        // This is a request/file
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
      {/* <div className={Styles['tab-container']}>
        <button
          className={`${Styles.tab} ${activeTab === 'Collections' ? Styles.active : ''}`}
          onClick={() => setActiveTab('Collections')}
          type="button"
        >
          Collections
        </button>
        <button
          className={`${Styles.tab} ${activeTab === 'History' ? Styles.active : ''}`}
          onClick={() => setActiveTab('History')}
          type="button"
        >
          History
        </button>
        <button className={Styles['search-btn']} type="button" onClick={() => document.querySelector(`.${Styles['search-input']}`).focus()}>
          <MagnifyingGlassIcon className={Styles['search-icon']} />
        </button>
      </div> */}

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
        {loading && <p>Loading...</p>}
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
                        ({filteredData.length} result{filteredData.length !== 1 ? 's' : ''})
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
