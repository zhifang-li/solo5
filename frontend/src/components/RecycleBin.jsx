import React, { useState, useEffect } from 'react';
import { Card, List, Button, message, Spin, Tooltip, Space, Tag } from 'antd';
import { DeleteOutlined, UndoOutlined } from '@ant-design/icons';
import axios from 'axios';

const RecycleBin = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecycledTasks();
  }, []);

  const fetchRecycledTasks = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/tasks/recycle');
      setTasks(response.data.items);
    } catch (error) {
      message.error('获取回收站任务失败');
      console.error('Error fetching recycled tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreTask = async (taskId) => {
    try {
      await axios.post(`http://localhost:8000/tasks/${taskId}/restore`);
      message.success('任务已恢复');
      fetchRecycledTasks();
    } catch (error) {
      message.error('恢复任务失败');
      console.error('Error restoring task:', error);
    }
  };

  const handlePermanentDelete = async (taskId) => {
    try {
      await axios.post(`http://localhost:8000/tasks/${taskId}/permanent-delete`);
      message.success('任务已永久删除');
      fetchRecycledTasks();
    } catch (error) {
      message.error('删除任务失败');
      console.error('Error permanently deleting task:', error);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'red';
      case 'medium': return 'orange';
      case 'low': return 'green';
      default: return 'default';
    }
  };

  return (
    <div>
      <Card className="card mb-20">
        <h2>回收站</h2>
        <List
          loading={loading}
          itemLayout="horizontal"
          dataSource={tasks}
          locale={{ emptyText: '回收站为空' }}
          renderItem={(task) => (
            <List.Item
              actions={[
                <Tooltip key="restore" title="恢复">
                  <Button
                    type="text"
                    icon={<UndoOutlined />}
                    onClick={() => handleRestoreTask(task.id)}
                  />
                </Tooltip>,
                <Tooltip key="delete" title="永久删除">
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handlePermanentDelete(task.id)}
                  />
                </Tooltip>
              ]}
            >
              <List.Item.Meta
                title={
                  <div className="flex-between">
                    <span style={{ textDecoration: 'line-through', color: '#999' }}>
                      {task.title}
                    </span>
                    <Space>
                      <Tag color={getPriorityColor(task.priority)}>
                        {task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}
                      </Tag>
                      {task.tags && task.tags.split(',').map((tag, index) => (
                        <Tag key={index} color="default">{tag}</Tag>
                      ))}
                      {task.due_date && (
                        <Tag color="blue">
                          {new Date(task.due_date).toLocaleDateString()}
                        </Tag>
                      )}
                    </Space>
                  </div>
                }
                description={task.description ? <span style={{ color: '#999' }}>{task.description}</span> : null}
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
};

export default RecycleBin;