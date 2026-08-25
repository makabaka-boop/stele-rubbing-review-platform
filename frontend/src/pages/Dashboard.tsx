import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Progress, List, Tag, Spin } from 'antd';
import {
  FileTextOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { dashboardAPI } from '../services/api';
import { DashboardStats } from '../types';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await dashboardAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('获取统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getReviewTrendOption = () => {
    if (!stats) return {};
    const dates: string[] = [];
    const counts: number[] = [];
    const trendMap = new Map(stats.review_trend.map((item) => [item.date, item.count]));
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dates.push(dateStr);
      counts.push(trendMap.get(dateStr) || 0);
    }
    return {
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: dates,
      },
      yAxis: { type: 'value' },
      series: [
        {
          name: '审校数量',
          type: 'line',
          data: counts,
          smooth: true,
          areaStyle: { opacity: 0.3 },
        },
      ],
    };
  };

  const getTagDistributionOption = () => {
    if (!stats) return {};
    return {
      tooltip: { trigger: 'item' },
      legend: { orient: 'vertical', left: 'left' },
      series: [
        {
          name: '标签分布',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
          data: stats.tag_distribution.map((item) => ({
            value: item.count,
            name: item.name,
            itemStyle: { color: item.color },
          })),
        },
      ],
    };
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!stats) return <div>数据加载失败</div>;

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>仪表盘</h2>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="总项目数"
              value={stats.total_projects}
              prefix={<FileTextOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="已确认字符"
              value={stats.confirmed_characters}
              prefix={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="待复核字符"
              value={stats.pending_characters}
              prefix={<ClockCircleOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="存疑字符"
              value={stats.doubtful_characters}
              prefix={<QuestionCircleOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="近7天审校趋势">
            <ReactECharts option={getReviewTrendOption()} style={{ height: 300 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="标签分布">
            <ReactECharts option={getTagDistributionOption()} style={{ height: 300 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card title="最近项目">
            <List
              dataSource={stats.recent_projects}
              renderItem={(project) => (
                <List.Item>
                  <List.Item.Meta
                    title={project.name}
                    description={
                      <div>
                        <div style={{ marginBottom: 8 }}>
                          完成进度: {project.completion_rate || 0}%（{project.confirmed_characters || 0}/{project.total_characters || 0}）
                        </div>
                        <Progress
                          percent={project.completion_rate || 0}
                          size="small"
                          status={project.completion_rate === 100 ? 'success' : 'active'}
                        />
                      </div>
                    }
                  />
                  <div>
                    <Tag color="blue">字符: {project.total_characters || 0}</Tag>
                    <Tag color="green">已确认: {project.confirmed_characters || 0}</Tag>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
