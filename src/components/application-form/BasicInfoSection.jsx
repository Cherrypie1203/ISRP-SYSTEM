import { RANK_CATEGORIES } from '../../data/isrpConfig.js'

export default function BasicInfoSection({ form, set, setPreviousByCriterion, CRITERIA }) {
  return (
    <div className="card card-pad mb">
      <h3 className="section-title">Application Details</h3>
      <div className="divider" />
      <div className="field-row">
        <div className="field">
          <label>Applying for (Rank Category) <span className="req">*</span></label>
          <select value={form.rankCategory} onChange={(e) => set({ rankCategory: e.target.value })}>
            {RANK_CATEGORIES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Current Rank</label>
          <input value={form.currentRank} onChange={(e) => set({ currentRank: e.target.value })} placeholder="e.g. Assistant Professor IV" />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Academic Year</label>
          <input value={form.academicYear} onChange={(e) => set({ academicYear: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label>Previous Points per Criterion (if previously evaluated)</label>
        <div className="hint" style={{ marginBottom: '.4rem' }}>
          Carried-over points from your last ISRP evaluation, per criterion (from your previous Summary of
          Evaluation). They are weighted together with your current points, as in the official Summary sheet.
          Leave 0 if none.
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: '.5rem' }}>
          {CRITERIA.map((c) => (
            <div key={c.key}>
              <label style={{ fontSize: '.72rem' }} title={c.name}>{c.code}. {c.key}</label>
              <input type="number" step="0.0001" min="0"
                value={form.previousByCriterion ? form.previousByCriterion[c.key] : 0}
                onChange={(e) => setPreviousByCriterion(c.key, e.target.value)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
