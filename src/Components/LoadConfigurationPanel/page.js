'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDownIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import styles from './LoadConfigurationPanel.module.css';
import { useDispatch } from 'react-redux';
import { setTotalUsers, setDuration, setRampupTime, setRampupSteps } from '../../app/redux/slices/loadConfigSlice'; // Make sure to import your actions

const LoadConfigurationPanel = () => {
//   const dispatch = useDispatch();
//   const strokeDashoffset = (totalUsers / 10000) * 100; // Example calculation
// const validDashOffset = !isNaN(strokeDashoffset) ? strokeDashoffset : 0; // Ensure no NaN

  const [totalUsers, setTotalUsers] = useState(500);
  const [duration, setDuration] = useState(5);
  const [rampupTime, setRampupTime] = useState('1m');
  const [rampupSteps, setRampupSteps] = useState('3');

  //  // Dispatch to Redux after component mounts and state variables change
  // useEffect(() => {
  //   // Dispatch actions to Redux store when state changes
  //   dispatch(setTotalUsers(totalUsers));
  //   dispatch(setDuration(duration));
  //   dispatch(setRampupTime(rampupTime));
  //   dispatch(setRampupSteps(rampupSteps));
  // }, [totalUsers, duration, rampupTime, rampupSteps, dispatch]);

  // // Slider change handler
  // const handleSliderChange = (value, setter, max) => {
  //   const numValue = Math.min(value, max);
  //   setter(numValue);
  // };


  return (
    <div className={styles.configurationContainer}>
      {/* Load Configuration Section */}
      <div className={styles.configSection}>
        <h2 className={styles.sectionTitle}>Load Configuration</h2>

        {/* Total Users */}
        <div className={styles.configItem}>
          <div className={styles.configHeader}>
            <InformationCircleIcon className={styles.infoIcon} />
            <span className={styles.configLabel}>Number of Requests</span>
          </div>
          <div className={styles.sliderContainer}>
            <div className={styles.sliderWrapper}>
              <input
                type="range"
                min="1"
                max="10000"
                value={totalUsers}
                onChange={(e) => handleSliderChange(parseInt(e.target.value), setTotalUsers, 10000)}
                className={styles.slider}
              />
              <div
                className={styles.sliderFill}
                style={{ width: `${(totalUsers / 10000) * 100}%` }}
              />
            </div>
            <div className={styles.inputGroup}>
              <input
                type="number"
                value={totalUsers}
                onChange={(e) => handleSliderChange(parseInt(e.target.value) || 0, setTotalUsers, 10000)}
                className={styles.numberInput}
              />
            </div>
          </div>
        </div>

        {/* Concurrency Level */}
        <div className={styles.configItem}>
          <div className={styles.configHeader}>
            <InformationCircleIcon className={styles.infoIcon} />
            <span className={styles.configLabel}>Concurrency Level</span>
          </div>
          <div className={styles.sliderContainer}>
            <div className={styles.sliderWrapper}>
              <input
                type="range"
                min="0"
                max="10000"
                value={duration}
                onChange={(e) => handleSliderChange(parseInt(e.target.value), setDuration, 1000)}
                className={styles.slider}
              />
              <div
                className={styles.sliderFill}
                style={{ width: `${(duration / 10000) * 100}%` }}
              />
            </div>
            <div className={styles.inputGroup}>
              <input
                type="number"
                value={duration}
                onChange={(e) => handleSliderChange(parseInt(e.target.value) || 0, setDuration, 60)}
                className={styles.numberInput}
              />
              <span className={styles.inputUnit}>Requests/sec</span>
            </div>
          </div>
        </div>
      </div>

      {/* Ramp Up Section */}
      <div className={`${styles.configSection} ${styles.rampSection}`}>
        <h2 className={styles.sectionTitle}>Ramp Up</h2>

        <div className={styles.rampContent}>
          <div className={styles.rampControls}>
            {/* Rampup Time */}
            <div className={styles.configItem}>
              <div className={styles.configHeader}>
                <InformationCircleIcon className={styles.infoIcon} />
                <span className={styles.configLabel}>Request Timeout (ms)</span>
              </div>
              <div className={styles.selectWrapper}>
                <select
                  value={rampupTime}
                  onChange={(e) => setRampupTime(e.target.value)}
                  className={styles.customSelect}
                >
                  <option value="1s">1000ms (1s)</option>
                  <option value="2s">2000ms (2s)</option>
                  <option value="3s">3000ms (3s)</option>
                  <option value="4s">4000ms (4s)</option>
                  <option value="5s">5000ms (5s)</option>
                  <option value="6s">6000ms (6s)</option>
                  <option value="7s">7000ms (7s)</option>
                  <option value="8s">8000ms (8s)</option>
                  <option value="9s">9000ms (9s)</option>
                  <option value="10s">10000ms (10s)</option>
                </select>
                <ChevronDownIcon className={styles.selectIcon} />
              </div>
            </div>

            {/* Rampup Steps */}
            <div className={styles.configItem}>
              <div className={styles.configHeader}>
                <InformationCircleIcon className={styles.infoIcon} />
                <span className={styles.configLabel}>Rampup Steps</span>
              </div>
              <div className={styles.selectWrapper}>
                <select
                  value={rampupSteps}
                  onChange={(e) => setRampupSteps(e.target.value)}
                  className={styles.customSelect}
                >
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="5">5</option>
                  <option value="10">10</option>
                </select>
                <ChevronDownIcon className={styles.selectIcon} />
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className={styles.chartContainer}>
            <div className={styles.chart}>
              <div className={styles.chartGrid}>
                <div className={styles.yAxis}>
                  <span className={styles.yLabel}>30k</span>
                  <span className={styles.yLabel}>20k</span>
                  <span className={styles.yLabel}>10k</span>
                </div>
                <div className={styles.chartArea}>
                  <svg viewBox="0 0 200 100" className={styles.chartSvg}>
                    <defs>
                      <linearGradient id="chartGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="100%" stopColor="#60a5fa" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 10 90 L 50 90 L 80 60 L 120 60 L 150 30 L 190 30"
                      stroke="url(#chartGradient)"
                      strokeWidth="3"
                      fill="none"
                      className={styles.chartLine}
                    />
                  </svg>
                </div>
                <div className={styles.xAxis}>
                  <span className={styles.xLabel}>1:00</span>
                  <span className={styles.xLabel}>15:00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadConfigurationPanel;
