import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import './App.css';

const API = 'http://localhost:8000';

function StatCard({ label, value, highlight }) {
  return (
    <div style={{
      background: highlight ? '#fee2e2' : '#f8fafc',
      border: `1px solid ${highlight ? '#fca5a5' : '#e2e8f0'}`,
      borderRadius: 12,
      padding: '20px 24px',
      minWidth: 160,
      textAlign: 'center'
    }}>
      <div style={{ fontSize: 28, fontWeight: 700, color: highlight ? '#dc2626' : '#1e293b' }}>{value}</div>
      <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{label}</div>
    </div>
  );
}

function TransactionRow({ txn }) {
  const fraud = txn.is_fraud;
  return (
    <tr style={{ background: fraud ? '#fff1f2' : 'white', borderBottom: '1px solid #f1f5f9' }}>
      <td style={{ padding: '10px 16px', fontFamily: 'monospace', fontSize: 13 }}>{txn.transaction_id}</td>
      <td style={{ padding: '10px 16px' }}>${txn.amount.toFixed(2)}</td>
      <td style={{ padding: '10px 16px' }}>{txn.product}</td>
      <td style={{ padding: '10px 16px' }}>{txn.card_type}</td>
      <td style={{ padding: '10px 16px' }}>
        <div style={{
          background: '#e2e8f0',
          borderRadius: 999,
          height: 8,
          width: 100,
          overflow: 'hidden'
        }}>
          <div style={{
            width: `${txn.score * 100}%`,
            height: '100%',
            background: txn.score > 0.6 ? '#dc2626' : txn.score > 0.4 ? '#f97316' : '#22c55e'
          }} />
        </div>
        <span style={{ fontSize: 11, color: '#64748b' }}>{(txn.score * 100).toFixed(1)}%</span>
      </td>
      <td style={{ padding: '10px 16px' }}>
        <span style={{
          padding: '3px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 600,
          background: fraud ? '#dc2626' : '#22c55e',
          color: 'white'
        }}>
          {fraud ? '🚨 FRAUD' : '✅ LEGIT'}
        </span>
      </td>
    </tr>
  );
}

export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({});
  const [scoreHistory, setScoreHistory] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [txRes, statRes] = await Promise.all([
          axios.get(`${API}/transactions`),
          axios.get(`${API}/stats`)
        ]);
        setTransactions(txRes.data);
        setStats(statRes.data);
        setScoreHistory(prev => [
          ...prev.slice(-29),
          { time: new Date().toLocaleTimeString(), avg_score: statRes.data.avg_score }
        ]);
      } catch (e) {
        console.error(e);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', minHeight: '100vh', background: '#f8fafc', padding: 32 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            🛡️ FraudStream
          </h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>Real-time credit card fraud detection pipeline</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 32, flexWrap: 'wrap' }}>
          <StatCard label="Transactions Processed" value={stats.total ?? 0} />
          <StatCard label="Fraud Detected" value={stats.fraud_count ?? 0} highlight={stats.fraud_count > 0} />
          <StatCard label="Fraud Rate" value={`${stats.fraud_rate ?? 0}%`} highlight={stats.fraud_rate > 5} />
          <StatCard label="Avg Risk Score" value={stats.avg_score ?? 0} />
        </div>

        {/* Chart */}
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', padding: 24, marginBottom: 32 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, color: '#1e293b', marginTop: 0, marginBottom: 16 }}>
            Avg Risk Score Over Time
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={scoreHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="time" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="avg_score" stroke="#6366f1" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Transaction Table */}
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, color: '#1e293b', margin: 0 }}>
              Live Transactions
            </h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  {['Transaction ID', 'Amount', 'Product', 'Card Type', 'Risk Score', 'Status'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', fontSize: 12, fontWeight: 600, color: '#64748b' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>
                    Waiting for transactions... make sure the producer is running.
                  </td></tr>
                ) : (
                  transactions.map(txn => <TransactionRow key={txn.transaction_id} txn={txn} />)
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}