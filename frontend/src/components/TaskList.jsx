import React, { useState, useEffect } from 'react';
import { Card, List, Button, Modal, Form, Input, Select, DatePicker, Checkbox, Tag, message, Spin, Tooltip, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Option } = Select;
const { TextArea } = Input;

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form] = Form.useForm();
  
  // 筛选和排序状态
  const [filters, setFilters] = useState({
    completed: null,
    priority: '',
    tags: '',
    sortBy: 'due_date',
    sortOrder: 'asc'
  });

  useEffect(() => {
    fetchTasks();
  }, [filters]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = {
        completed: filters.completed,
        priority: filters.priority,
        tags: filters.tags,
        sort_by: filters.sortBy,
        sort_order: filters.sortOrder
      };
      const response = await axios.get('http://localhost:8000/tasks', { params });
      setTasks(response.data.items);
    } catch (error) {
      message.error('获取任务列表失败');
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = () => {
    setEditingTask(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    form.setFieldsValue({
      title: task.title,
      description: task.description,
      priority: task.priority,
      due_date: task.due_date ? new Date(task.due_date) : null,
      tags: task.tags ? task.tags.split(',') : [],
      completed: task.completed
    });
    setModalVisible(true);
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await axios.delete(`http://localhost:8000/tasks/${taskId}`);
      message.success('任务已移至回收站');
      fetchTasks();
    } catch (error) {
      message.error('删除任务失败');
      console.error('Error deleting task:', error);
    }
  };

  const handleSubmit = async (values) => {
    try {
      const taskData = {
        title: values.title,
        description: values.description,
        priority: values.priority,
        due_date: values.due_date,
        tags: values.tags.join(','),
        completed: values.completed
      };

      if (editingTask) {
        await axios.put(`http://localhost:8000/tasks/${editingTask.id}`, taskData);
        message.success('任务更新成功');
      } else {
        await axios.post('http://localhost:8000/tasks', taskData);
        message.success('任务创建成功');
      }
      setModalVisible(false);
      fetchTasks();
    } catch (error) {
      message.error('操作失败');
      console.error('Error submitting task:', error);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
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
      <Card className="card flex-between">
        <h2>任务管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddTask}>
          添加任务
        </Button>
      </Card>

      <Card className="card mb-20">
        <div className="flex-between mb-10">
          <Select
            placeholder="状态"
            style={{ width: 120 }}
            allowClear
            onChange={(value) => handleFilterChange('completed', value)}
          >
            <Option value={false}>未完成</Option>
            <Option value={true}>已完成</Option>
          </Select>
          
          <Select
            placeholder="优先级"
            style={{ width: 120 }}
            allowClear
            onChange={(value) => handleFilterChange('priority', value)}
          >
            <Option value="high">高</Option>
            <Option value="medium">中</Option>
            <Option value="low">低</Option>
          </Select>
          
          <Select
            placeholder="标签"
            style={{ width: 120 }}
            allowClear
            onChange={(value) => handleFilterChange('tags', value)}
          >
            <Option value="工作">工作</Option>
            <Option value="学习">学习</Option>
            <Option value="生活">生活</Option>
          </Select>
          
          <Select
            placeholder="排序"
            style={{ width: 150 }}
            defaultValue="due_date-asc"
            onChange={(value) => {
              const [sortBy, sortOrder] = value.split('-');
              handleFilterChange('sortBy', sortBy);
              handleFilterChange('sortOrder', sortOrder);
            }}
          >
            <Option value="due_date-asc">截止日期 升序</Option>
            <Option value="due_date-desc">截止日期 降序</Option>
            <Option value="priority-asc">优先级 升序</Option>
          </Select>
        </div>

        <List
          loading={loading}
          itemLayout="horizontal"
          dataSource={tasks}
          renderItem={(task) => (
            <List.Item
              actions={[
                <Tooltip key="edit" title="编辑">
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => handleEditTask(task)}
                  />
                </Tooltip>,
                <Tooltip key="delete" title="删除">
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handleDeleteTask(task.id)}
                  />
                </Tooltip>
              ]}
            >
              <List.Item.Meta
                avatar={
                  <Checkbox
                    checked={task.completed}
                    onChange={async (e) => {
                      try {
                        await axios.put(`http://localhost:8000/tasks/${task.id}`, {
                          completed: e.target.checked
                        });
                        fetchTasks();
                      } catch (error) {
                        message.error('更新任务状态失败');
                      }
                    }}
                  />
                }
                title={
                  <div className="flex-between">
                    <span style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>
                      {task.title}
                    </span>
                    <Space>
                      <Tag color={getPriorityColor(task.priority)}>
                        {task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}
                      </Tag>
                      {task.tags && task.tags.split(',').map((tag, index) => (
                        <Tag key={index}>{tag}</Tag>
                      ))}
                      {task.due_date && (
                        <Tag color={new Date(task.due_date) < new Date() && !task.completed ? 'red' : 'blue'}>
                          {new Date(task.due_date).toLocaleDateString()}
                        </Tag>
                      )}
                    </Space>
                  </div>
                }
                description={task.description}
              />
            </List.Item>
          )}
        />
      </Card>

      <Modal
        title={editingTask ? '编辑任务' : '添加任务'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入任务标题' }]}
          >
            <Input placeholder="请输入任务标题" />
          </Form.Item>
          
          <Form.Item
            name="description"
            label="描述"
          >
            <TextArea rows={4} placeholder="请输入任务描述" />
          </Form.Item>
          
          <Form.Item
            name="priority"
            label="优先级"
            rules={[{ required: true, message: '请选择优先级' }]}
          >
            <Select placeholder="请选择优先级">
              <Option value="high">高</Option>
              <Option value="medium">中</Option>
              <Option value="low">低</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="due_date"
            label="截止日期"
          >
            <DatePicker style={{ width: '100%' }} placeholder="请选择截止日期" />
          </Form.Item>
          
          <Form.Item
            name="tags"
            label="标签"
          >
            <Select
              mode="multiple"
              placeholder="请选择标签"
              style={{ width: '100%' }}
            >
              <Option value="工作">工作</Option>
              <Option value="学习">学习</Option>
              <Option value="生活">生活</Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="completed"
            valuePropName="checked"
          >
            <Checkbox>已完成</Checkbox>
          </Form.Item>
          
          <div className="flex-between">
            <Button onClick={() => setModalVisible(false)}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              {editingTask ? '更新' : '创建'}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default TaskList;