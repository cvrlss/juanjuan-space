"""Group study prompts without rewriting their Markdown or D1 keys."""
import re
from build_bank import plain, Text

# Permanent question IDs (zero-based suffixes), independent of display order.
# All members remain separate, editable sources. The first ID owns study progress.
MYSQL = [
    ('索引', '', [2]),
    ('', '', [5]),
    ('', '聚簇索引、非聚簇索引、回表与覆盖索引', [6, 7]),
    ('', '最左前缀原则与联合索引案例', [8, 18, 19]),
    ('', '', [3]),
    ('SQL 优化', '', [0]),
    ('', '', [1]),
    ('事务与日志', 'ACID 四大特性及实现原理', [13, 14]),
    ('', '事务隔离级别与三种并发读问题', [4, 12]),
    ('', 'MVCC 的实现原理', [23]),
    ('', '三大日志的区别与作用', [15, 16]),
    ('数据库架构', '分库分表及水平、垂直拆分', [9, 11]),
    ('', '', [10]),
    ('', '', [17]),
    ('其他高频问题', '', [20]),
    ('', '', [21]),
]

REDIS = [
    ('基础与数据结构', 'Redis 的业务场景及选型原因', [5]),
    ('', 'Redis 数据类型及适用场景', [1]),
    ('', '五种常见数据结构的底层实现', [2]),
    ('线程模型与内存管理', 'Redis 为什么这么快？IO 多路复用原理', [3, 4]),
    ('', 'Redis 6.0 为什么引入多线程？', [20]),
    ('', '过期删除与内存淘汰策略', [7, 18]),
    ('缓存实战', '缓存穿透、击穿与雪崩', [9]),
    ('', '大 Key 与热 Key 的危害及解决方案', [13]),
    ('', '缓存与数据库的双写一致性', [10, 12, 17]),
    ('', 'Caffeine + Redis + MySQL 两级缓存一致性', [11]),
    ('分布式锁', '分布式锁如何续期？看门狗机制', [8]),
    ('持久化与高可用', 'RDB 和 AOF 持久化机制及优缺点', [6]),
    ('', '主从复制原理', [14]),
    ('', '哨兵机制与故障转移', [15]),
    ('', 'Redis Cluster 数据分片原理', [19]),
    ('', 'Redis 如何保证高可用与宕机容灾', [0, 16]),
]


def split_logs(source):
    # Move the last list item to its own entry. A future change to this boundary
    # must fail the build rather than dropping text or guessing another split.
    title = re.sub(r'^\d+[.、]\s*', '', source['t'])
    logs, sep, isolation = title.partition('？')
    assert sep and 'MVCC' in isolation
    body = source['a']
    head, marker, tail = body.partition('<li>隔离性如何保证（MVCC）')
    assert marker and head.count('<li>') == 3 and '<li>' not in tail
    left = head + '</ol></aside>'
    right = '<aside class="color2"><ul>' + marker + tail.replace('</ol>', '</ul>', 1)
    def text(html):
        parser = Text()
        parser.feed(html)
        return ''.join(parser.v)
    assert text(body) == text(left) + text(right)
    return (dict(id=source['id'], t=logs + sep, h=logs + sep, a=left),
            dict(id='16-23', t=isolation, h=isolation, a=right))


def renumber(card, number):
    card['h'] = re.sub(r'^(<span[^>]*>)\d+([.、])', rf'\g<1>{number}\2', card['h'])
    assert plain(card['h']) == re.sub(r'^\d+', str(number), card['t'])
    card['t'] = plain(card['h'])


def organize_mysql(topic, practice):
    sources = {q['id']: q.copy() for q in topic['qs']}
    assert set(sources) == {f'16-{i}' for i in range(23)}
    sources['16-15'], sources['16-23'] = split_logs(sources['16-15'])
    # Keep the published answer and existing study records under their original key.
    ranking = sources.pop('16-22')
    renumber(ranking, len(practice['qs']) + 1)
    practice['qs'].append(ranking)
    topic['qs'] = group_cards(sources, '16', MYSQL)


def organize_redis(topic):
    sources = {q['id']: q.copy() for q in topic['qs']}
    assert set(sources) == {f'18-{i}' for i in range(21)}
    topic['qs'] = group_cards(sources, '18', REDIS)


def group_cards(sources, prefix, layout):
    cards = []
    for number, (section, label, ids) in enumerate(layout, 1):
        parts = [sources.pop(f'{prefix}-{i}') for i in ids]
        primary = parts[0]['id']
        if len(parts) > 1 or primary == '16-23':
            # Preserve every original prompt, only stripping its old auto-number.
            for p in parts:
                p['h'] = re.sub(r'^<span[^>]*>\d+[.、]</span>\s*', '', p['h'])
                assert plain(p['h']) == re.sub(r'^\d+[.、]\s*', '', p['t'])
                p['t'] = plain(p['h'])
            if primary == '16-4':
                parts.reverse()  # Define the three read phenomena before the table.
            card = dict(id=primary, t=f'{number}. {label}', parts=parts)
        else:
            card, = parts
            renumber(card, number)
            if label:
                card['toc'] = f'{number}. {label}'
        if section:
            card['section'] = section
        cards.append(card)
    assert not sources
    return cards
