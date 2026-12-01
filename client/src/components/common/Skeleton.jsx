/**
 * Skeleton loading components — use while async data is loading.
 *
 * Usage:
 *   <Skeleton.Table rows={5} cols={4} />
 *   <Skeleton.Card />
 *   <Skeleton.Line width="60%" />
 *   <Skeleton.StatCard count={4} />
 */

const base = 'animate-pulse bg-gray-200 rounded';

const Line = ({ width = '100%', height = '1rem', className = '' }) => (
  <div className={`${base} ${className}`} style={{ width, height }} />
);

const Card = ({ className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-3 ${className}`}>
    <Line width="40%" height="1.1rem" />
    <Line width="100%" />
    <Line width="80%" />
    <Line width="60%" />
  </div>
);

const StatCard = ({ count = 4 }) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-3">
        <div className="flex justify-between items-start">
          <div className={`${base} w-10 h-10 rounded-lg`} />
          <Line width="30%" height="0.8rem" />
        </div>
        <Line width="50%" height="1.5rem" />
        <Line width="70%" />
      </div>
    ))}
  </div>
);

const TableRow = ({ cols }) => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <Line width={i === 0 ? '80%' : i % 2 === 0 ? '60%' : '40%'} />
      </td>
    ))}
  </tr>
);

const Table = ({ rows = 5, cols = 4 }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
    {/* Header */}
    <div className="px-4 py-3 border-b border-gray-100 flex gap-4">
      {Array.from({ length: cols }).map((_, i) => (
        <Line key={i} width={`${60 + i * 10}px`} height="0.85rem" />
      ))}
    </div>
    <table className="w-full">
      <tbody>
        {Array.from({ length: rows }).map((_, i) => (
          <TableRow key={i} cols={cols} />
        ))}
      </tbody>
    </table>
  </div>
);

const Form = ({ fields = 4 }) => (
  <div className="space-y-4">
    {Array.from({ length: fields }).map((_, i) => (
      <div key={i} className="space-y-1">
        <Line width="30%" height="0.85rem" />
        <div className={`${base} w-full h-10 rounded-lg`} />
      </div>
    ))}
  </div>
);

const Skeleton = { Line, Card, StatCard, Table, Form };
export default Skeleton;
