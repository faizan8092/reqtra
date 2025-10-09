// components/EnvironmentVariablesModal.js
'use client';

import { useState, useEffect } from 'react';
import { 
  XMarkIcon, 
  PlusIcon, 
  TrashIcon, 
  EyeIcon, 
  EyeSlashIcon, 
  ClipboardDocumentIcon,
  MagnifyingGlassIcon,
  CheckIcon,
  LockClosedIcon
} from '@heroicons/react/24/outline';
import styles from './EnvironmentVariablesModal.module.css';

export default function EnvironmentVariablesModal({ isOpen, onClose, environment = 'dev' }) {
  const [variables, setVariables] = useState([]);
  const [visibleSecrets, setVisibleSecrets] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedIndex, setCopiedIndex] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const storageKey = `env_variables_${environment}`;
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        try {
          setVariables(JSON.parse(stored));
        } catch (error) {
          console.error('Failed to parse stored variables:', error);
          setVariables([]);
        }
      }
    }
  }, [isOpen, environment]);

  const saveToLocalStorage = (vars) => {
    const storageKey = `env_variables_${environment}`;
    localStorage.setItem(storageKey, JSON.stringify(vars));
  };

  const addVariable = () => {
    const newVariables = [...variables, { name: '', value: '', isSecret: false }];
    setVariables(newVariables);
  };

  const updateVariable = (index, field, value) => {
    const newVariables = [...variables];
    newVariables[index] = { ...newVariables[index], [field]: value };
    setVariables(newVariables);
  };

  const deleteVariable = (index) => {
    const newVariables = variables.filter((_, i) => i !== index);
    setVariables(newVariables);
    saveToLocalStorage(newVariables);
  };

  const toggleSecretVisibility = (index) => {
    const newVisibleSecrets = new Set(visibleSecrets);
    if (newVisibleSecrets.has(index)) {
      newVisibleSecrets.delete(index);
    } else {
      newVisibleSecrets.add(index);
    }
    setVisibleSecrets(newVisibleSecrets);
  };

  const copyToClipboard = (text, index) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleSave = () => {
    const validVariables = variables.filter(v => v.name.trim() !== '');
    saveToLocalStorage(validVariables);
    // onClose();
  };

  const filteredVariables = variables.filter(v =>
    v.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className={styles.envModalOverlay}>
      <div className={styles.envModalContainer}>
        {/* Header */}
        <div className={styles.envModalHeader}>
          <div>
            <h2 className={styles.envModalTitle}>Environment Variables</h2>
            <p className={styles.envModalSubtitle}>
              Environment: <span className={styles.envName}>{environment}</span>
            </p>
          </div>
          <button onClick={onClose} className={styles.closeBtn}>
            <XMarkIcon className={styles.iconMd} />
          </button>
        </div>

        {/* Search Bar */}
        <div className={styles.searchSection}>
          <div className={styles.searchWrapper}>
            <MagnifyingGlassIcon className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search variables..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <button onClick={addVariable} className={styles.addBtn}>
            <PlusIcon className={styles.iconSm} />
            Add variable
          </button>
        </div>

        {/* Table */}
        <div className={styles.tableContainer}>
          {filteredVariables.length > 0 ? (
            <table className={styles.variablesTable}>
              <thead>
                <tr>
                  <th className={styles.tableHeader}>Variable</th>
                  <th className={styles.tableHeader}>Value</th>
                  <th className={styles.tableHeaderActions}></th>
                </tr>
              </thead>
              <tbody>
                {filteredVariables.map((variable, index) => (
                  <tr key={index} className={styles.tableRow}>
                    <td className={styles.tableCell}>
                      <input
                        type="text"
                        placeholder="variable_name"
                        value={variable.name}
                        onChange={(e) => updateVariable(index, 'name', e.target.value)}
                        className={styles.variableInput}
                      />
                    </td>
                    <td className={styles.tableCell}>
                      <div className={styles.valueInputWrapper}>
                        <input
                          type={variable.isSecret && !visibleSecrets.has(index) ? 'password' : 'text'}
                          placeholder="value"
                          value={variable.value}
                          onChange={(e) => updateVariable(index, 'value', e.target.value)}
                          className={`${styles.variableInput} ${styles.valueInput}`}
                        />
                        <div className={styles.inputActions}>
                          <button
                            onClick={() => copyToClipboard(variable.value, index)}
                            className={styles.actionBtn}
                            title="Copy to clipboard"
                          >
                            {copiedIndex === index ? (
                              <CheckIcon className={`${styles.iconSm} ${styles.iconSuccess}`} />
                            ) : (
                              <ClipboardDocumentIcon className={styles.iconSm} />
                            )}
                          </button>
                          {variable.isSecret && (
                            <button
                              onClick={() => toggleSecretVisibility(index)}
                              className={styles.actionBtn}
                            >
                              {visibleSecrets.has(index) ? (
                                <EyeSlashIcon className={styles.iconSm} />
                              ) : (
                                <EyeIcon className={styles.iconSm} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className={styles.tableCellActions}>
                      <div className={styles.actionButtons}>
                        <button
                          onClick={() => updateVariable(index, 'isSecret', !variable.isSecret)}
                          className={`${styles.actionBtn} ${variable.isSecret ? styles.secretActive : ''}`}
                          title="Toggle secret"
                        >
                          <LockClosedIcon className={styles.iconSm} />
                        </button>
                        <button
                          onClick={() => deleteVariable(index)}
                          className={`${styles.actionBtn} ${styles.deleteBtn}`}
                          title="Delete variable"
                        >
                          <TrashIcon className={styles.iconSm} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIconWrapper}>
                <PlusIcon className={styles.emptyIcon} />
              </div>
              <p className={styles.emptyTitle}>No variables defined yet</p>
              <p className={styles.emptySubtitle}>Click "Add variable" to create your first one</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={styles.envModalFooter}>
          <div className={styles.variableCount}>
            {variables.length} variable{variables.length !== 1 ? 's' : ''}
          </div>
          <div className={styles.footerActions}>
            <button onClick={onClose} className={styles.cancelBtn}>
              Cancel
            </button>
            <button onClick={handleSave} className={styles.saveBtn}>
              <CheckIcon className={styles.iconMd} />
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
