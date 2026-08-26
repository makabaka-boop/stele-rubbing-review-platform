import React, { useState, useEffect, useRef } from 'react';
import {
  Button,
  Table,
  Modal,
  Form,
  Input,
  Space,
  Popconfirm,
  message,
  Tag,
  Progress,
  Card,
  List,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  FileImageOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { projectAPI, rubbingAPI } from '../services/api';
import { Project, Rubbing } from '../types';

const Projects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [rubbings, setRubbings] = useState<Rubbing[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRubbingModalOpen, setIsRubbingModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [coverErrors, setCoverErrors] = useState<Record<number, boolean>>({});
  const rubbingRequestRef = useRef(0);
  const [form] = Form.useForm();
  const [rubbingForm] = Form.useForm();
  const navigate = useNavigate();

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      setRubbings([]);
      fetchRubbings(selectedProject.id);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await projectAPI.getAll();
      setProjects(response.data);
      if (response.data.length > 0 && !selectedProject) {
        setSelectedProject(response.data[0]);
      }
    } catch (error) {
      message.error('获取项目列表失败');
    }
  };

  const fetchRubbings = async (projectId: number) => {
    const requestId = ++rubbingRequestRef.current;
    try {
      const response = await rubbingAPI.getAll(projectId);
      if (requestId === rubbingRequestRef.current) {
        setRubbings(response.data);
      }
    } catch (error) {
      if (requestId === rubbingRequestRef.current) {
        message.error('获取拓片列表失败');
      }
    }
  };

  const handleAddProject = () => {
    setEditingProject(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    form.setFieldsValue(project);
    setIsModalOpen(true);
  };

  const handleDeleteProject = async (id: number) => {
    try {
      await projectAPI.delete(id);
      message.success('删除成功');
      fetchProjects();
      if (selectedProject?.id === id) {
        setSelectedProject(null);
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmitProject = async (values: { name: string; description: string }) => {
    setLoading(true);
    try {
      if (editingProject) {
        await projectAPI.update(editingProject.id, { ...values, status: 'active' });
        message.success('更新成功');
      } else {
        await projectAPI.create(values);
        message.success('创建成功');
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (error) {
      message.error('操作失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRubbing = () => {
    rubbingForm.resetFields();
    setIsRubbingModalOpen(true);
  };

  const validateImageUrl = async (_: unknown, value: string) => {
    if (!value) return Promise.reject(new Error('请输入图片URL'));
    try {
      new URL(value);
    } catch {
      return Promise.reject(new Error('请输入有效的图片URL'));
    }
    const loadable = await new Promise<boolean>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = value;
    });
    return loadable
      ? Promise.resolve()
      : Promise.reject(new Error('图片无法加载，请检查URL是否有效'));
  };

  const handleSubmitRubbing = async (values: { name: string; image_url: string }) => {
    if (!selectedProject) return;
    setLoading(true);
    try {
      await rubbingAPI.create({ ...values, project_id: selectedProject.id });
      message.success('拓片添加成功');
      setIsRubbingModalOpen(false);
      fetchRubbings(selectedProject.id);
    } catch (error) {
      message.error('添加失败');
    } finally {
      setLoading(false);
    }
  };

  const projectColumns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '字符数',
      key: 'chars',
      render: (_: unknown, record: Project) => (
        <Tag color="blue">{record.total_characters || 0} 个</Tag>
      ),
    },
    {
      title: '完成进度',
      key: 'progress',
      render: (_: unknown, record: Project) => (
        <Progress
          percent={record.completion_rate || 0}
          size="small"
          status={record.completion_rate === 100 ? 'success' : 'active'}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Project) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEditProject(record)}
          />
          <Popconfirm
            title="确定要删除这个项目吗？"
            onConfirm={() => handleDeleteProject(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2>项目管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddProject}>
          新建项目
        </Button>
      </div>

      <Table
        columns={projectColumns}
        dataSource={projects}
        rowKey="id"
        loading={loading}
        scroll={{ x: 'max-content' }}
        onRow={(record) => ({
          onClick: () => setSelectedProject(record),
          style: { cursor: 'pointer' },
        })}
        rowClassName={(record) =>
          record.id === selectedProject?.id ? 'ant-table-row-selected' : ''
        }
        style={{ marginBottom: 24 }}
      />

      {selectedProject && (
        <Card
          title={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>拓片列表 - {selectedProject.name}</span>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAddRubbing}>
                添加拓片
              </Button>
            </div>
          }
        >
          <List
            grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4 }}
            dataSource={rubbings}
            renderItem={(rubbing) => (
              <List.Item>
                <Card
                  hoverable
                  cover={
                    <div
                      style={{
                        height: 150,
                        background: '#f0f0f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {rubbing.image_url && !coverErrors[rubbing.id] ? (
                        <img
                          src={rubbing.image_url}
                          alt={rubbing.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={() =>
                            setCoverErrors((prev) => ({ ...prev, [rubbing.id]: true }))
                          }
                        />
                      ) : (
                        <FileImageOutlined style={{ fontSize: 48, color: '#999' }} />
                      )}
                    </div>
                  }
                  onClick={() => navigate(`/rubbing/${rubbing.id}`)}
                >
                  <Card.Meta
                    title={rubbing.name}
                    description={
                      <div>
                        <Tag color="blue">总数: {rubbing.total_characters || 0}</Tag>
                        <Tag color="green">已确认: {rubbing.confirmed_characters || 0}</Tag>
                        <Tag color="orange">存疑: {rubbing.doubtful_characters || 0}</Tag>
                      </div>
                    }
                  />
                </Card>
              </List.Item>
            )}
          />
        </Card>
      )}

      <Modal
        title={editingProject ? '编辑项目' : '新建项目'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmitProject}>
          <Form.Item
            name="name"
            label="项目名称"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="请输入项目名称" />
          </Form.Item>
          <Form.Item name="description" label="项目描述">
            <Input.TextArea rows={4} placeholder="请输入项目描述" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {editingProject ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="添加拓片"
        open={isRubbingModalOpen}
        onCancel={() => setIsRubbingModalOpen(false)}
        footer={null}
      >
        <Form form={rubbingForm} layout="vertical" onFinish={handleSubmitRubbing}>
          <Form.Item
            name="name"
            label="拓片名称"
            rules={[{ required: true, message: '请输入拓片名称' }]}
          >
            <Input placeholder="请输入拓片名称" />
          </Form.Item>
          <Form.Item
            name="image_url"
            label="图片URL"
            validateFirst
            rules={[{ validator: validateImageUrl }]}
          >
            <Input placeholder="请输入拓片图片URL" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              添加
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Projects;
