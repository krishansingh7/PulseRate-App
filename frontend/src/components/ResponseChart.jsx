import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';

const formatTime = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const data = payload[0]?.payload;
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-hover)',
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: 13,
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{formatTime(data?.checkedAt || label)}</div>
      {data?.status === 'up' ? (
        <div style={{ color: 'var(--up)', fontWeight: 600 }}>
          ✓ Up — {data.responseTime}ms
        </div>
      ) : (
        <div style={{ color: 'var(--down)', fontWeight: 600 }}>✗ Down</div>
      )}
    </div>
  );
};

export default function ResponseChart({ logs = [] }) {
  if (!logs.length) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)', fontSize: 14 }}>
        No ping data yet. Checks will appear here once the monitor runs.
      </div>
    );
  }

  // Reverse so oldest is on the left
  const data = [...logs].reverse().map((l) => ({
    ...l,
    responseTime: l.status === 'up' ? l.responseTime : 0,
    time: formatTime(l.checkedAt),
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="responseGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="time"
          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}ms`}
          width={55}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine y={0} stroke="var(--border)" strokeDasharray="3 3" />
        <Area
          type="monotone"
          dataKey="responseTime"
          stroke="var(--accent)"
          strokeWidth={2}
          fill="url(#responseGradient)"
          dot={(props) => {
            const { cx, cy, payload } = props;
            return (
              <circle
                key={`dot-${cx}-${cy}`}
                cx={cx} cy={cy} r={3}
                fill={payload.status === 'up' ? 'var(--up)' : 'var(--down)'}
                stroke="none"
              />
            );
          }}
          activeDot={{ r: 5, fill: 'var(--accent)' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
