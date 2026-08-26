import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Button,
  Card,
  Input,
  Select,
  Tag,
  List,
  Avatar,
  Space,
  Divider,
  message,
  Popconfirm,
  Tabs,
  Typography,
} from 'antd';
import {
  DeleteOutlined,
  CheckCircleOutlined,
  QuestionCircleOutlined,
  ClockCircleOutlined,
  TagOutlined,
  FilterOutlined,
  UserOutlined,
  DiffOutlined,
} from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import { rubbingAPI, characterAPI, tagAPI, reviewAPI } from '../services/api';
import { Rubbing, Character, Tag as TagType, Review, CharacterVersion } from '../types';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const RubbingEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const rubbingId = parseInt(id || '0');

  const [rubbing, setRubbing] = useState<Rubbing | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [versions, setVersions] = useState<CharacterVersion[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentBox, setCurrentBox] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [filterTagIds, setFilterTagIds] = useState<number[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [imageError, setImageError] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    fetchRubbing();
    fetchCharacters();
    fetchTags();
    setSelectedCharacter(null);
    setReviews([]);
    setVersions([]);
    setNewComment('');
    setImageError(false);
  }, [rubbingId]);

  const filteredCharacters = useMemo(() => {
    return characters.filter((char) => {
      const statusMatch = !filterStatus || char.status === filterStatus;
      const tagMatch =
        filterTagIds.length === 0 ||
        filterTagIds.every((tagId) => char.tags?.some((t) => t.id === tagId));
      return statusMatch && tagMatch;
    });
  }, [characters, filterStatus, filterTagIds]);

  useEffect(() => {
    if (selectedCharacter) {
      fetchReviews(selectedCharacter.id);
      fetchVersions(selectedCharacter.id);
      setNewComment('');
    } else {
      setReviews([]);
      setVersions([]);
      setNewComment('');
    }
  }, [selectedCharacter?.id]);

  useEffect(() => {
    if (!selectedCharacter) return;
    const isVisible = filteredCharacters.some((c) => c.id === selectedCharacter.id);
    if (!isVisible) {
      setSelectedCharacter(null);
    }
  }, [filteredCharacters, selectedCharacter]);

  const fetchRubbing = async () => {
    try {
      const response = await rubbingAPI.getById(rubbingId);
      setRubbing(response.data);
    } catch (error) {
      message.error('获取拓片信息失败');
    }
  };

  const refreshCharacters = async () => {
    try {
      const response = await characterAPI.getAll(rubbingId);
      const updatedCharacters = response.data;
      setCharacters(updatedCharacters);
      setSelectedCharacter((prev) => {
        if (!prev) return prev;
        const updated = updatedCharacters.find((c) => c.id === prev.id);
        return updated || prev;
      });
    } catch (error) {
      message.error('获取字符列表失败');
    }
  };

  const fetchCharacters = async () => {
    try {
      const response = await characterAPI.getAll(rubbingId);
      setCharacters(response.data);
    } catch (error) {
      message.error('获取字符列表失败');
    }
  };

  const fetchTags = async () => {
    try {
      const response = await tagAPI.getAll();
      setTags(response.data);
    } catch (error) {
      console.error('获取标签失败:', error);
    }
  };

  const fetchReviews = async (charId: number) => {
    try {
      const response = await reviewAPI.getByCharacter(charId);
      setReviews(response.data);
    } catch (error) {
      console.error('获取审校意见失败:', error);
    }
  };

  const fetchVersions = async (charId: number) => {
    try {
      const response = await characterAPI.getVersions(charId);
      setVersions(response.data);
    } catch (error) {
      console.error('获取版本历史失败:', error);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    isDrawingRef.current = true;
    setIsDrawing(true);
    setStartPos({ x, y });
    setCurrentBox({ x, y, width: 0, height: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawingRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const width = Math.abs(x - startPos.x);
    const height = Math.abs(y - startPos.y);
    const boxX = Math.min(startPos.x, x);
    const boxY = Math.min(startPos.y, y);

    setCurrentBox({ x: boxX, y: boxY, width, height });
  };

  const handleMouseUp = async () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setIsDrawing(false);

    if (currentBox.width > 10 && currentBox.height > 10) {
      try {
        const response = await characterAPI.create({
          rubbing_id: rubbingId,
          x: Math.round(currentBox.x),
          y: Math.round(currentBox.y),
          width: Math.round(currentBox.width),
          height: Math.round(currentBox.height),
          transcription: '',
          status: 'pending',
        });
        message.success('字符区域已添加');
        const newChar = response.data;
        setCharacters((prev) => [...prev, { ...newChar, tags: [] }]);
        setSelectedCharacter({ ...newChar, tags: [] });
      } catch (error) {
        message.error('添加字符区域失败');
      }
    }
    setCurrentBox({ x: 0, y: 0, width: 0, height: 0 });
  };

  const handleCharacterMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    isDrawingRef.current = false;
    setIsDrawing(false);
  };

  const handleUpdateTranscription = async (transcription: string) => {
    if (!selectedCharacter) return;
    try {
      await characterAPI.update(selectedCharacter.id, {
        ...selectedCharacter,
        transcription,
      });
      message.success('释文已更新');
      refreshCharacters();
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleUpdateStatus = async (status: string) => {
    if (!selectedCharacter) return;
    const previousStatus = selectedCharacter.status;
    setSelectedCharacter({ ...selectedCharacter, status: status as any });
    try {
      await characterAPI.update(selectedCharacter.id, {
        ...selectedCharacter,
        status: status as any,
      });
      message.success('状态已更新');
      refreshCharacters();
    } catch (error) {
      message.error('更新失败');
      setSelectedCharacter({ ...selectedCharacter, status: previousStatus });
    }
  };

  const handleDeleteCharacter = async (charId: number) => {
    try {
      await characterAPI.delete(charId);
      message.success('已删除');
      setCharacters((prev) => prev.filter((c) => c.id !== charId));
      if (selectedCharacter?.id === charId) {
        setSelectedCharacter(null);
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleAddTag = async (tagId: number) => {
    if (!selectedCharacter) return;
    const tagToAdd = tags.find((t) => t.id === tagId);
    if (!tagToAdd) return;

    const optimisticTags = [...(selectedCharacter.tags || []), tagToAdd];
    setSelectedCharacter({ ...selectedCharacter, tags: optimisticTags });

    try {
      await characterAPI.addTag(selectedCharacter.id, tagId);
      message.success('标签已添加');
      refreshCharacters();
    } catch (error) {
      message.error('添加标签失败');
      setSelectedCharacter({ ...selectedCharacter, tags: selectedCharacter.tags || [] });
    }
  };

  const handleRemoveTag = async (tagId: number) => {
    if (!selectedCharacter) return;
    const optimisticTags = (selectedCharacter.tags || []).filter((t) => t.id !== tagId);
    setSelectedCharacter({ ...selectedCharacter, tags: optimisticTags });

    try {
      await characterAPI.removeTag(selectedCharacter.id, tagId);
      message.success('标签已移除');
      refreshCharacters();
    } catch (error) {
      message.error('移除标签失败');
      refreshCharacters();
    }
  };

  const handleAddReview = async () => {
    if (!selectedCharacter || !newComment.trim()) return;
    const comment = newComment;
    setNewComment('');
    try {
      await reviewAPI.create({
        character_id: selectedCharacter.id,
        comment,
      });
      message.success('审校意见已添加');
      fetchReviews(selectedCharacter.id);
    } catch (error) {
      message.error('添加失败');
      setNewComment(comment);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'doubtful':
        return <QuestionCircleOutlined style={{ color: '#faad14' }} />;
      default:
        return <ClockCircleOutlined style={{ color: '#1890ff' }} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return '#52c41a';
      case 'doubtful':
        return '#faad14';
      default:
        return '#1890ff';
    }
  };

  const statusOptions = [
    { value: 'pending', label: '待复核' },
    { value: 'confirmed', label: '已确认' },
    { value: 'doubtful', label: '存疑' },
  ];

  const imageUrl = rubbing?.image_url && !imageError
    ? rubbing.image_url
    : 'https://picsum.photos/800/1000';

  return (
    <div className="rubbing-editor-layout">
      <div className="rubbing-editor-main">
        <Card
          title={
            <div className="rubbing-editor-title">
              <span>{rubbing?.name || '拓片编辑'}</span>
              <Tag style={{ marginLeft: 8 }}>点击并拖动鼠标框选字符区域</Tag>
            </div>
          }
          bodyStyle={{ padding: 16, textAlign: 'center' }}
          extra={
            <div className="rubbing-editor-filters">
              <Space wrap>
                <FilterOutlined />
                <Select
                  placeholder="按状态筛选"
                  style={{ width: 120 }}
                  value={filterStatus || undefined}
                  onChange={(value) => setFilterStatus(value || '')}
                  allowClear
                >
                  {statusOptions.map((opt) => (
                    <Option key={opt.value} value={opt.value}>
                      {getStatusIcon(opt.value)} {opt.label}
                    </Option>
                  ))}
                </Select>
                <Select
                  placeholder="按标签筛选"
                  style={{ width: 150 }}
                  value={filterTagIds.length > 0 ? filterTagIds : undefined}
                  onChange={(values) => setFilterTagIds(values || [])}
                  mode="multiple"
                  allowClear
                  maxTagCount={2}
                >
                  {tags.map((tag) => (
                    <Option key={tag.id} value={tag.id}>
                      <Tag color={tag.color}>{tag.name}</Tag>
                    </Option>
                  ))}
                </Select>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  共 {filteredCharacters.length} 个字符
                </Text>
              </Space>
            </div>
          }
        >
          <div
            ref={containerRef}
            className="rubbing-image-container"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ display: 'inline-block', position: 'relative' }}
          >
            <img
              ref={imageRef}
              src={imageUrl}
              alt="拓片"
              style={{ maxWidth: '100%', display: 'block' }}
              draggable={false}
              onError={() => setImageError(true)}
            />

            {filteredCharacters.map((char) => {
              const isSelected = selectedCharacter?.id === char.id;
              const statusColor = getStatusColor(char.status);
              return (
                <div
                  key={char.id}
                  className={`character-box status-${char.status} ${
                    isSelected ? 'selected' : ''
                  }`}
                  style={{
                    position: 'absolute',
                    left: char.x,
                    top: char.y,
                    width: char.width,
                    height: char.height,
                    border: `2px solid ${statusColor}`,
                    background: isSelected
                      ? `${statusColor}33`
                      : 'rgba(255, 255, 255, 0.1)',
                    boxShadow: isSelected ? `0 0 0 2px ${statusColor}` : 'none',
                    cursor: 'pointer',
                  }}
                  onMouseDown={handleCharacterMouseDown}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCharacter(char);
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: -20,
                      left: 0,
                      background: 'white',
                      padding: '0 4px',
                      fontSize: 12,
                      border: '1px solid #d9d9d9',
                      borderRadius: 2,
                    }}
                  >
                    {char.transcription || '?'}
                  </span>
                </div>
              );
            })}

            {isDrawing && (
              <div
                className="drawing-box"
                style={{
                  position: 'absolute',
                  left: currentBox.x,
                  top: currentBox.y,
                  width: currentBox.width,
                  height: currentBox.height,
                  border: '2px dashed #ff4d4f',
                  background: 'rgba(255, 77, 79, 0.1)',
                  pointerEvents: 'none',
                }}
              />
            )}
          </div>
        </Card>
      </div>

      <div className="rubbing-editor-sidebar">
        <Card title="字符详情" size="small">
          {selectedCharacter ? (
            <div>
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <div style={{ marginBottom: 8, fontWeight: 'bold' }}>释文录入</div>
                  <TextArea
                    rows={2}
                    value={selectedCharacter.transcription}
                    onChange={(e) =>
                      setSelectedCharacter({
                        ...selectedCharacter,
                        transcription: e.target.value,
                      })
                    }
                    onBlur={(e) => handleUpdateTranscription(e.target.value)}
                    placeholder="请输入释文..."
                  />
                </div>

                <div>
                  <div style={{ marginBottom: 8, fontWeight: 'bold' }}>状态设置</div>
                  <Select
                    value={selectedCharacter.status}
                    onChange={handleUpdateStatus}
                    style={{ width: '100%' }}
                  >
                    {statusOptions.map((opt) => (
                      <Option key={opt.value} value={opt.value}>
                        {getStatusIcon(opt.value)} {opt.label}
                      </Option>
                    ))}
                  </Select>
                </div>

                <div>
                  <div style={{ marginBottom: 8, fontWeight: 'bold' }}>
                    <TagOutlined /> 标签
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    {selectedCharacter.tags?.map((tag) => (
                      <Tag
                        key={tag.id}
                        color={tag.color}
                        closable
                        onClose={(e) => {
                          e.preventDefault();
                          handleRemoveTag(tag.id);
                        }}
                        style={{ marginBottom: 4 }}
                      >
                        {tag.name}
                      </Tag>
                    ))}
                  </div>
                  <Select
                    placeholder="添加标签"
                    style={{ width: '100%' }}
                    onChange={handleAddTag}
                    value={undefined}
                  >
                    {tags
                      .filter(
                        (t) => !selectedCharacter.tags?.find((st) => st.id === t.id)
                      )
                      .map((tag) => (
                        <Option key={tag.id} value={tag.id}>
                          <Tag color={tag.color}>{tag.name}</Tag>
                        </Option>
                      ))}
                  </Select>
                </div>

                <Divider style={{ margin: '12px 0' }} />

                <Tabs
                  items={[
                    {
                      key: '1',
                      label: `审校意见 (${reviews.length})`,
                      children: (
                        <div>
                          <List
                            dataSource={reviews}
                            locale={{ emptyText: '暂无审校意见' }}
                            renderItem={(review) => (
                              <div style={{ padding: '12px 0', borderBottom: '1px solid #f0f0f0' }}>
                                <Space style={{ marginBottom: 8 }}>
                                  <Avatar size="small" icon={<UserOutlined />} />
                                  <Text strong>{review.username || '匿名用户'}</Text>
                                  <Text type="secondary" style={{ fontSize: 12 }}>
                                    {review.created_at}
                                  </Text>
                                </Space>
                                <Paragraph style={{ marginBottom: 0, paddingLeft: 40 }}>
                                  {review.comment}
                                </Paragraph>
                              </div>
                            )}
                            style={{ marginBottom: 16 }}
                          />
                          <div>
                            <TextArea
                              rows={3}
                              value={newComment}
                              onChange={(e) => setNewComment(e.target.value)}
                              placeholder="添加审校意见..."
                              style={{ marginBottom: 8 }}
                            />
                            <Button
                              type="primary"
                              onClick={handleAddReview}
                              disabled={!newComment.trim()}
                            >
                              提交意见
                            </Button>
                          </div>
                        </div>
                      ),
                    },
                    {
                      key: '2',
                      label: `版本历史 (${versions.length})`,
                      children: (
                        <List
                          dataSource={versions}
                          locale={{ emptyText: '暂无版本历史' }}
                          renderItem={(version, index) => {
                            const prevVersion = versions[index + 1];
                            const hasDiff = prevVersion && (
                              version.transcription !== prevVersion.transcription ||
                              version.status !== prevVersion.status
                            );
                            return (
                              <div style={{ padding: '12px 0', borderBottom: '1px solid #f0f0f0' }}>
                                <Space style={{ marginBottom: 8 }}>
                                  <span style={{ fontSize: 16, fontWeight: 'bold' }}>
                                    {version.transcription || '(空)'}
                                  </span>
                                  <Tag color={getStatusColor(version.status)}>
                                    {statusOptions.find((s) => s.value === version.status)?.label}
                                  </Tag>
                                </Space>
                                <div style={{ color: '#666', fontSize: 12, marginBottom: 8 }}>
                                  <div>修改时间: {version.created_at}</div>
                                  <div>修改用户: {version.username || '未知'}</div>
                                </div>
                                {hasDiff && (
                                  <Card size="small" title={<span><DiffOutlined /> 与上一版本差异</span>} style={{ marginTop: 8 }}>
                                    {version.transcription !== prevVersion.transcription && (
                                      <div style={{ marginBottom: 8 }}>
                                        <Text strong>释文变更：</Text>
                                        <del style={{ color: '#ff4d4f', margin: '0 8px' }}>
                                          {prevVersion.transcription || '(空)'}
                                        </del>
                                        <span>→</span>
                                        <ins style={{ color: '#52c41a', margin: '0 8px', textDecoration: 'none' }}>
                                          {version.transcription || '(空)'}
                                        </ins>
                                      </div>
                                    )}
                                    {version.status !== prevVersion.status && (
                                      <div>
                                        <Text strong>状态变更：</Text>
                                        <Tag color={getStatusColor(prevVersion.status)}>
                                          {statusOptions.find((s) => s.value === prevVersion.status)?.label}
                                        </Tag>
                                        <span style={{ margin: '0 8px' }}>→</span>
                                        <Tag color={getStatusColor(version.status)}>
                                          {statusOptions.find((s) => s.value === version.status)?.label}
                                        </Tag>
                                      </div>
                                    )}
                                  </Card>
                                )}
                              </div>
                            );
                          }}
                        />
                      ),
                    },
                  ]}
                />

                <Divider style={{ margin: '12px 0' }} />

                <Popconfirm
                  title="确定要删除这个字符区域吗？"
                  onConfirm={() => handleDeleteCharacter(selectedCharacter.id)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button danger icon={<DeleteOutlined />} block>
                    删除此字符区域
                  </Button>
                </Popconfirm>
              </Space>
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>
              请在左侧图片上点击选择或框选新的字符区域
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default RubbingEditor;
