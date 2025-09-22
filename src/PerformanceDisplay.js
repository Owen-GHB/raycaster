// PerformanceDisplay.js - Displays performance metrics

import { h } from 'preact';

export default function PerformanceDisplay({ performanceMetrics }) {
  return (
    <div style={{ 
      height: '140px', 
      border: '1px solid #000', 
      padding: '10px',
      fontFamily: 'monospace',
      fontSize: '12px'
    }}>
      <h3>Performance Metrics</h3>
      <p>FPS: {performanceMetrics.fps}</p>
      <p>Floor/Ceiling: {performanceMetrics.floorTime.toFixed(2)}ms</p>
      <p>Walls: {performanceMetrics.wallTime.toFixed(2)}ms</p>
      <p>Total Render: {performanceMetrics.renderTime.toFixed(2)}ms</p>
    </div>
  );
}