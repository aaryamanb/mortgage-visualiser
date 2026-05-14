import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceDot,
} from 'recharts'

import {
  useMemo,
  useState,
  useEffect,
} from 'react'

type MortgageRow = {
  year: number
  mortgageLeft: number
  interestPaid: number
  principalPaid: number
}

function calculateSchedule(
  mortgage: number,
  annualPayment: number,
  interestRate: number,
  years: number,
): MortgageRow[] {
  const rows: MortgageRow[] = []

  let remaining = mortgage

  for (let year = 1; year <= years; year++) {
    const interestPaid = remaining * interestRate

    const principalPaid =
      annualPayment - interestPaid

    remaining -= principalPaid

    if (remaining < 0) {
      remaining = 0
    }

    rows.push({
      year: Number(year.toFixed(1)),
      mortgageLeft: Number(
        remaining.toFixed(2),
      ),
      interestPaid: Number(
        interestPaid.toFixed(2),
      ),
      principalPaid: Number(
        principalPaid.toFixed(2),
      ),
    })

    if (remaining <= 0) {
      break
    }
  }

  return rows
}

function interpolateData(
  data: MortgageRow[],
): MortgageRow[] {
  const interpolated: MortgageRow[] = []

  for (let i = 0; i < data.length - 1; i++) {
    const current = data[i]
    const next = data[i + 1]

    interpolated.push(current)

    for (
      let step = 1;
      step < 10;
      step++
    ) {
      const t = step / 10

      interpolated.push({
        year: Number(
          (
            current.year + t
          ).toFixed(1),
        ),

        mortgageLeft: Number(
          (
            current.mortgageLeft +
            (next.mortgageLeft -
              current.mortgageLeft) *
              t
          ).toFixed(2),
        ),

        interestPaid: Number(
          (
            current.interestPaid +
            (next.interestPaid -
              current.interestPaid) *
              t
          ).toFixed(2),
        ),

        principalPaid: Number(
          (
            current.principalPaid +
            (next.principalPaid -
              current.principalPaid) *
              t
          ).toFixed(2),
        ),
      })
    }
  }

  interpolated.push(
    data[data.length - 1],
  )

  return interpolated
}

function findPreciseIntersection(
  data: MortgageRow[],
) {
  let closestPoint = null

  let closestDiff = Infinity

  for (const row of data) {
    const diff = Math.abs(
      row.principalPaid -
        row.interestPaid,
    )

    if (diff < closestDiff) {
      closestDiff = diff

      closestPoint = {
        year: row.year,
        value:
          (row.principalPaid +
            row.interestPaid) /
          2,
      }
    }
  }

  return closestPoint
}

export default function App() {
  const DEFAULTS = {
    cost: 600,
    depositPercent: 20,
    interest: 5,
    term: 25,
    yearlyPayment: 40,
  }

  const [cost, setCost] = useState(
    DEFAULTS.cost,
  )

  const [depositPercent, setDepositPercent] =
    useState(DEFAULTS.depositPercent)

  const [interest, setInterest] =
    useState(DEFAULTS.interest)

  const [term, setTerm] = useState(
    DEFAULTS.term,
  )

  const [yearlyPayment, setYearlyPayment] =
    useState(DEFAULTS.yearlyPayment)

  const [depositPulse, setDepositPulse] =
    useState(false)

  const [paymentPulse, setPaymentPulse] =
    useState(false)

  const [showMarker, setShowMarker] =
    useState(false)

  const [
    hoveredRow,
    setHoveredRow,
  ] = useState<MortgageRow | null>(null)

  useEffect(() => {
    setShowMarker(false)

    const timer = setTimeout(() => {
      setShowMarker(true)
    }, 850)

    return () => clearTimeout(timer)
  }, [
    cost,
    depositPercent,
    interest,
    term,
    yearlyPayment,
  ])

  useEffect(() => {
    if (depositPulse) {
      const timer = setTimeout(() => {
        setDepositPulse(false)
      }, 350)

      return () => clearTimeout(timer)
    }
  }, [depositPulse])

  useEffect(() => {
    if (paymentPulse) {
      const timer = setTimeout(() => {
        setPaymentPulse(false)
      }, 350)

      return () => clearTimeout(timer)
    }
  }, [paymentPulse])

  function resetParameters() {
    setCost(DEFAULTS.cost)

    setDepositPercent(
      DEFAULTS.depositPercent,
    )

    setInterest(DEFAULTS.interest)

    setTerm(DEFAULTS.term)

    setYearlyPayment(
      DEFAULTS.yearlyPayment,
    )
  }

  function updateDepositFromPercent(
    percent: number,
  ) {
    setDepositPercent(percent)
    setDepositPulse(true)
  }

  function updateYearlyPayment(
    yearly: number,
  ) {
    setYearlyPayment(yearly)
    setPaymentPulse(true)
  }

  function updateMonthlyPayment(
    monthly: number,
  ) {
    setYearlyPayment(monthly * 12)
    setPaymentPulse(true)
  }

  const monthlyPayment = Number(
    (yearlyPayment / 12).toFixed(2),
  )

  const syncedDeposit = Number(
    ((depositPercent / 100) * cost).toFixed(1),
  )

  const mortgage = cost - syncedDeposit

  const rawData = useMemo(() => {
    return calculateSchedule(
      mortgage,
      yearlyPayment,
      interest / 100,
      term,
    )
  }, [
    mortgage,
    yearlyPayment,
    interest,
    term,
  ])

  const data = useMemo(() => {
    return interpolateData(rawData)
  }, [rawData])

  const crossoverPoint =
    findPreciseIntersection(data)

  const totalInterestPaid =
    rawData.reduce(
      (sum, row) =>
        sum + row.interestPaid,
      0,
    )

  const totalPaid =
    mortgage + totalInterestPaid

  const interestAsPercentOfHouse =
    (totalInterestPaid / cost) * 100

  function CustomInterestTooltip({
    active,
    payload,
    label,
  }: any) {
    const row =
      hoveredRow ||
      (active &&
      payload &&
      payload.length
        ? {
            year: label,
            interestPaid:
              payload[0].value,
            principalPaid:
              payload[1].value,
          }
        : null)

    if (!row) return null

    return (
      <div
        style={{
          background: 'white',
          border: '1px solid #ddd',
          padding: '10px 12px',
          fontSize: 12,
          boxShadow:
            '0 6px 18px rgba(0,0,0,0.08)',
        }}
      >
        <div
          style={{
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          {Number(row.year).toFixed(1)}{' '}
          years
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent:
              'space-between',
            gap: 20,
            marginBottom: 6,
          }}
        >
          <span>Interest Paid</span>

          <span>
            {Number(
              row.interestPaid,
            ).toFixed(1)}
            K
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent:
              'space-between',
            gap: 20,
          }}
        >
          <span>Principal Paid</span>

          <span>
            {Number(
              row.principalPaid,
            ).toFixed(1)}
            K
          </span>
        </div>
      </div>
    )
  }

  function CustomMortgageTooltip({
    active,
    payload,
    label,
  }: any) {
    const row =
      hoveredRow ||
      (active &&
      payload &&
      payload.length
        ? {
            year: label,
            mortgageLeft:
              payload[0].value,
          }
        : null)

    if (!row) return null

    return (
      <div
        style={{
          background: 'white',
          border: '1px solid #ddd',
          padding: '10px 12px',
          fontSize: 12,
          boxShadow:
            '0 6px 18px rgba(0,0,0,0.08)',
        }}
      >
        <div
          style={{
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          {Number(row.year).toFixed(1)}{' '}
          years
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent:
              'space-between',
            gap: 20,
          }}
        >
          <span>Mortgage Left</span>

          <span>
            {Number(
              row.mortgageLeft,
            ).toFixed(1)}
            K
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <main className="main-panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div className="app-title">
            Mortgage Visualizer
          </div>

          <a
            href="https://github.com/aaryamanb/mortgage-visualiser"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12,
              color: '#666',
              textDecoration: 'none',
              border: '1px solid #ddd',
              padding: '4px 8px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background =
                '#111'

              e.currentTarget.style.color =
                'white'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background =
                'white'

              e.currentTarget.style.color =
                '#666'
            }}
          >
            View Source
          </a>
        </div>

        <div className="content-grid">
          <div className="table-panel">
            <table>
              <thead>
                <tr>
                  <th>Year</th>

                  <th>
                    Mortgage Left (K)
                  </th>

                  <th>
                    Interest Paid (K)
                  </th>

                  <th>
                    Principal Paid (K)
                  </th>
                </tr>
              </thead>

              <tbody>
                {rawData.map((row) => (
                  <tr
                    key={row.year}
                    onMouseEnter={() =>
                      setHoveredRow(row)
                    }
                    onMouseLeave={() =>
                      setHoveredRow(null)
                    }
                    style={{
                      cursor: 'pointer',
                    }}
                  >
                    <td>{row.year}</td>

                    <td>
                      {row.mortgageLeft.toFixed(
                        1,
                      )}
                    </td>

                    <td>
                      {row.interestPaid.toFixed(
                        1,
                      )}
                    </td>

                    <td>
                      {row.principalPaid.toFixed(
                        1,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="graphs-panel">
            <div
              className="graph-block graph-large"
              style={{
                position: 'relative',
              }}
            >
              <div className="section-title">
                Interest vs Principal Paid
              </div>

              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <LineChart data={data}>
                  <CartesianGrid stroke="#f1f1f1" />

                  <XAxis
                    dataKey="year"
                    type="number"
                    domain={[
                      1,
                      term,
                    ]}
                  />

                  <YAxis />

                  <Tooltip
                    content={
                      <CustomInterestTooltip />
                    }
                  />

                  <Line
                    type="monotone"
                    dataKey="interestPaid"
                    stroke="#111"
                    strokeWidth={2}
                    dot={false}
                    animationDuration={700}
                  />

                  <Line
                    type="monotone"
                    dataKey="principalPaid"
                    stroke="#777"
                    strokeWidth={2}
                    dot={false}
                    animationDuration={700}
                  />

                  {showMarker &&
                    crossoverPoint && (
                      <ReferenceDot
                        x={
                          crossoverPoint.year
                        }
                        y={
                          crossoverPoint.value
                        }
                        r={7}
                        fill="#ff0000"
                        stroke="none"
                      />
                    )}
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="graph-block graph-small">
              <div className="section-title">
                Mortgage Left
              </div>

              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <LineChart data={data}>
                  <CartesianGrid stroke="#f1f1f1" />

                  <XAxis
                    dataKey="year"
                    type="number"
                    domain={[
                      1,
                      term,
                    ]}
                  />

                  <YAxis />

                  <Tooltip
                    content={
                      <CustomMortgageTooltip />
                    }
                  />

                  <Line
                    type="monotone"
                    dataKey="mortgageLeft"
                    stroke="#111"
                    strokeWidth={2}
                    dot={false}
                    animationDuration={700}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </main>

      <aside className="sidebar">
        <div
          style={{
            display: 'flex',
            justifyContent:
              'space-between',
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          <div className="section-title">
            Parameters
          </div>

          <button
            onClick={resetParameters}
            style={{
              border:
                '1px solid #ddd',

              background: 'white',

              padding:
                '6px 12px',

              fontSize: 12,

              cursor: 'pointer',

              transition:
                'all 0.2s ease',
            }}
          >
            Reset
          </button>
        </div>

        <Slider
          label="Cost (K)"
          value={cost}
          min={50}
          max={2000}
          step={5}
          onChange={setCost}
        />

        <LinkedSliderGroup
          pulse={depositPulse}
        >
          <Slider
            label="Deposit (%)"
            value={depositPercent}
            min={0}
            max={100}
            step={0.5}
            onChange={
              updateDepositFromPercent
            }
          />

          <Slider
            label="Deposit (K)"
            value={syncedDeposit}
            min={0}
            max={cost}
            step={1}
            onChange={(value) =>
              updateDepositFromPercent(
                (value / cost) * 100,
              )
            }
          />
        </LinkedSliderGroup>

        <Slider
          label="Interest (%)"
          value={interest}
          min={0}
          max={15}
          step={0.01}
          onChange={setInterest}
        />

        <Slider
          label="Mortgage Term"
          value={term}
          min={1}
          max={40}
          step={1}
          onChange={setTerm}
        />

        <LinkedSliderGroup
          pulse={paymentPulse}
        >
          <Slider
            label="Monthly Payment (K)"
            value={monthlyPayment}
            min={0.1}
            max={20}
            step={0.01}
            onChange={
              updateMonthlyPayment
            }
          />

          <Slider
            label="Yearly Payment (K)"
            value={yearlyPayment}
            min={1}
            max={240}
            step={1}
            onChange={
              updateYearlyPayment
            }
          />
        </LinkedSliderGroup>

        <div className="summary-panel">
          <div className="section-title">
            Summary
          </div>

          <SummaryRow
            label="Total Interest Paid"
            value={`${totalInterestPaid.toFixed(
              1,
            )}K`}
          />

          <SummaryRow
            label="Total Paid"
            value={`${totalPaid.toFixed(
              1,
            )}K`}
          />

          <SummaryRow
            label="Interest as % of House"
            value={`${interestAsPercentOfHouse.toFixed(
              1,
            )}%`}
          />
        </div>
      </aside>
    </div>
  )
}

type SliderProps = {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: SliderProps) {
  return (
    <div className="slider-group">
      <div className="slider-header">
        <div className="slider-label">
          {label}
        </div>

        <input
          className="slider-value-input"
          type="number"
          value={value}
          onChange={(e) =>
            onChange(
              Number(e.target.value),
            )
          }
        />
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) =>
          onChange(Number(e.target.value))
        }
      />
    </div>
  )
}

function LinkedSliderGroup({
  children,
  pulse,
}: {
  children: React.ReactNode
  pulse: boolean
}) {
  return (
    <div
      style={{
        position: 'relative',
        marginBottom: 10,
        paddingBottom: 8,
        borderBottom:
          '1px solid rgba(0,0,0,0.06)',
        transition: 'all 0.25s ease',
        transform: pulse
          ? 'scale(1.01)'
          : 'scale(1)',
        opacity: pulse ? 0.92 : 1,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: -10,
          top: 10,
          bottom: 10,
          width: 2,
          background: pulse
            ? '#111'
            : '#ddd',
          transition: 'all 0.25s ease',
        }}
      />

      {children}
    </div>
  )
}

function SummaryRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="summary-row">
      <span>{label}</span>

      <span>{value}</span>
    </div>
  )
}