import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { Layout, Menu, Typography } from 'antd';
import Dashboard from './components/Dashboard';
import TaskList from './components/TaskList';
import RecycleBin from './components/RecycleBin';
import './index.css';

const { Header, Content, Footer } = Layout;
const { Title } = Typography;

function App() {
  return (
    <Router>
      <Layout className="app-container">
        <Header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Title level={3} style={{ color: 'white', margin: 0 }}>个人任务管理工具</Title>
          <Menu theme="dark" mode="horizontal" defaultSelectedKeys={['dashboard']}>
            <Menu.Item key="dashboard">
              <Link to="/">仪表盘</Link>
            </Menu.Item>
            <Menu.Item key="tasks">
              <Link to="/tasks">任务管理</Link>
            </Menu.Item>
            <Menu.Item key="recycle">
              <Link to="/recycle">回收站</Link>
            </Menu.Item>
          </Menu>
        </Header>
        <Content className="content-container">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<TaskList />} />
            <Route path="/recycle" element={<RecycleBin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Content>
        <Footer className="footer">
          个人任务管理工具 ©2026
        </Footer>
      </Layout>
    </Router>
  );
}

export default App;