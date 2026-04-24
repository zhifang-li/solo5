import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Spin, message } from 'antd';
import * as echarts from 'echarts';
import axios from 'axios';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [dailyData, setDailyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchDailyData();
  }, []);

  useEffect(() => {
    if (dailyData.length > 0) {
      renderChart();
    }
  }, [dailyData]);

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://localhost:8000/stats');
      setStats(response.data);
    } catch (error) {
      message.error('获取统计数据失败');
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyData = async () => {
    try {
      const response = await axios.get('http://localhost:8000/stats/daily-completed');
      setDailyData(response.data);
    } catch (error) {
      message.error('获取每日完成数据失败');
      console.error('Error fetching daily data:', error);
    }
  };

  const renderChart = () => {
    const chartDom = document.getElementById('daily-chart');
    if (!chartDom) return;
    
    const myChart = echarts.init(chartDom);
    const option = {
      title: {
        text: '最近7天完成任务数',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis'
      },
      xAxis: {
        type: 'category',
        data: dailyData.map(item => item.date)
      },
      yAxis: {
        type: 'value',
        minInterval: 1
      },
      series: [{
        data: dailyData.map(item => item.count),
        type: 'bar',
        showBackground: true,
        backgroundStyle: {
          color: 'rgba(180, 180, 180, 0.2)'
        }
      }]
    };
    
    myChart.setOption(option);
    
    window.addEventListener('resize', () => {
      myChart.resize();
    });
  };

  if (loading) {
    return <div className="flex-center"><Spin size="large" /></div>;
  }

  return (
    <div>
      <Row gutter={[16, 16]} className="mb-20">
        <Col span={6}>
          <Card>
            <Statistic 
              title="总任务数" 
              value={stats?.total || 0} 
              prefix={<span>📋</span>} 
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="已完成" 
              value={stats?.completed || 0} 
              prefix={<span>✅</span>} 
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="未完成" 
              value={stats?.pending || 0} 
              prefix={<span>⏳</span>} 
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic 
              title="逾期未完成" 
              value={stats?.overdue || 0} 
              prefix={<span>⚠️</span>} 
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>
      
      <Card className="card">
        <div id="daily-chart" style={{ width: '100%', height: 400 }}></div>
      </Card>
    </div>
  );
};

export default Dashboard;