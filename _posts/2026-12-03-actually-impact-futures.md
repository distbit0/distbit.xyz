---
articleUrl: https://distbit.xyz/actually-impact-futures
author: distbit
category: blog
date: 2026-12-03 00:00
description: ''
gist_url: https://gist.github.com/1906750660be85a0f69290899104bb11
headerImage: false
hidden: false
layout: post
live: false
published: true
tag: []
title: Actually impact futures
---




# (Actually) impact futures  

## Event-conditional futures  

A prediction market prices which of several mutually exclusive outcomes a question will resolve to. An event-conditional market asks what another asset or metric will be worth under each outcome.  

Consider the next US midterm elections, with two relevant outcomes. A pair of Bitcoin conditional markets could price:  

- the expected Bitcoin price under outcome A, in which Republicans lose control of Congress; and  
- the expected Bitcoin price under outcome B, in which they retain control.  

If the two conditional prices are `$110,000` and `$100,000`, the market is pricing a `$10,000` difference between those two possible political outcomes.   

Several platforms have offerings which permit trading in markets conditional on different event outcomes. [Butter](https://butter.markets/) has previously deployed such markets while [Proof](https://www.proof.trade/),  [if.market](https://www.if.market/), [Lightcone](https://lightcone.xyz/), and [Branchpoint](https://www.branchpoint.xyz/) are building or piloting similar markets. [MetaDAO](https://docs.metadao.fi/governance/markets) applies the design specifically to governance proposals. Some of these products are already called impact markets: if.market's tagline is "Trade the impact. Before the outcome." and Lightcone describes itself as offering impact markets. Their positions still pay the asset's price under one outcome, rather than the difference between outcomes that the impact futures below pay.  

Throughout, each outcome is assumed to have a separate asset-futures market, collateralised by claims that pay `$1` only if that outcome occurs. The future associated with the realised outcome settles at the asset's spot price at settlement, while the other becomes worthless. `price_a(t)` denotes the asset-futures quote conditional on outcome A at observation time `t`, which is the market's expected asset price if A occurs; `price_b(t)` denotes the corresponding quote conditional on outcome B.  

## What an impact future is and why it is useful  

An impact future is a derivative whose underlying is the market-implied event spread: the difference between the asset's conditional prices under two outcomes. This spread is used here as the event's impact estimate:  

`impact(t) = price_a(t) - price_b(t)`  

For the instruments developed here, the two direct financial uses are hedging and speculation. They use two forms of claim on `terminal_impact`, the value of an impact index at settlement; later sections construct that index. An outcome-conditional impact claim pays `terminal_impact` if its outcome occurs and nothing otherwise. An unconditional impact claim pays it under either outcome. Both are scalar claims over a disclosed range of the index, collateralised by outcome claims and quoted in dollars.  

For hedging, consider someone who holds one Bitcoin and wants their payoff to be independent of the election outcome. One minimal hedge is to short one outcome-A impact claim. The holder's payoff is then:  

- under outcome A, `price_a - terminal_impact`; and  
- under outcome B, `price_b`.  

When the index reads the conditional markets, `terminal_impact = price_a - price_b`, so both expressions equal `price_b`. Buying one outcome-B impact claim provides the equivalent hedge while making both expressions equal `price_a`. Either position cancels the outcome-contingent difference on the market's pre-resolution estimates. For a larger holding, its size scales with the number of asset units being hedged. With the event-beta index described later, the hedge is exact only in expectation.  

The hedge is indexed to the market's impact estimate, averaged over a window shortly before resolution. If that estimate rises from `$10,000` to `$20,000`, its outcome-contingent payment doubles automatically rather than leaving the holder with a fixed `$10,000` hedge. This keeps the protection aligned with the market-implied difference in the asset's value between outcomes without requiring the holder to keep resizing it.  

For speculation, an unconditional impact claim gives direct exposure to changes in the spread. Suppose the market prices Bitcoin at `$110,000` under outcome A and `$100,000` under outcome B. A trader who expects the spread to rise from `$10,000` to `$15,000` can trade that view without also taking a position on Bitcoin's full price level. A Bitcoin movement that adds the same amount to both conditional prices cancels from the spread. A proportional movement does not: if both conditional prices double, so does the dollar spread.  

This isolation makes impact futures better suited to speculation than event-conditional futures. A trader who forecasts the spread correctly bears far less risk from unrelated asset-price and event-probability moves than a conditional-futures trader, so the same capital can support a larger, more leveraged position and earn more from the correct forecast. A conditional-futures trader who is right about the event's impact can still lose money when the asset moves for other reasons. Among the frictions of MetaDAO's conditional markets listed by [its founder](https://x.com/metaproph3t/status/1923081743621337173) are that users do not expect to make much money and that the markets do not satisfy the same "gambling urge" as Polymarket. Isolation does not make a market engaging by itself; the subject mostly does, so the strongest candidates pair an asset with an event people already argue about.  

The event spread is a market-implied comparison between outcomes, not by itself an identified causal effect. It measures the price difference traders expect the asset market to reflect near the event. An impact future settles to that estimate, averaged over a window before resolution, rather than to the impact the event turns out to have on the asset price. The two differ to the extent that spot traders reacting to the event hold different information about its effect than impact-future traders held when the settlement estimate was recorded. Hedgers retain exposure to that difference.  

### Example applications  

Impact futures are most useful when an event remains unresolved for long enough that its estimated impact changes while unrelated asset-price movements obscure that signal. Examples include:  

- **Merger arbitrageurs (speculators):** trade an outcome-independent approval impact future to forecast the deal's effect without betting on approval probability or the broader market.  
- **Biotech investors (speculators):** trade a trial-result impact future on sponsor or competitor equity to isolate the result's value from its probability and sector moves.  
- **Shareholders and creditors (hedgers):** short an adverse-ruling-conditional impact future on company equity or debt; its payoff increases as the expected remedy becomes more damaging.  
- **Tokenholders (hedgers):** short a proposal-passes-conditional impact future on the governed token, offsetting the proposal's estimated loss while retaining exposure to unrelated token gains.  
- **Public-company boards (market sponsors):** subsidise an outcome-independent impact future on their shares for completing versus abandoning a proposed acquisition, buying a market estimate of the share-price difference before deciding whether to proceed.  
- **Macro traders (speculators):** trade an outcome-independent election, tariff, sanctions, rate-decision, or ceasefire impact future without taking event-probability or market-direction risk.  

## Why prediction-market positions require rebalancing  

An ordinary prediction-market position can approximate the hedge by fixing a payment for one outcome. After observing a `$10,000` event spread in the conditional markets, a holder of one Bitcoin could short `10,000` outcome-A claims or buy `10,000` outcome-B claims, assuming each claim pays `$1`.   

Standard conditional markets are therefore highly complementary with event markets even when the expected impact is stable enough that a fixed event-market position requires little rebalancing. The event market supplies the outcome-contingent payment, while the conditional spread supplies a market-informed hedge ratio for a given amount of asset exposure. Without that spread, the holder must guess the event's expected impact or infer it from historical co-movement between the asset price and outcome probability. The latter is noisy; when the expected impact changes, it is also backward-looking and cannot reflect the revision until it appears in enough new joint price history.  

The required number of claims changes with the impact estimate, not with outcome probability. If the position remains sized for a `$10,000` spread after the estimate rises to `$20,000`, it leaves `$10,000` of residual outcome exposure. This difference between the current exposure and the fixed hedge amount is the hedge's rebalancing basis.  

Probability changes while the impact estimate remains stable require no rebalance and create no such basis. The mis-sizing itself changes the holder's wealth only when probability moves, including its final move to zero or one at resolution. When the estimate changes while probability is stable, the holder can therefore leave the position mis-sized for a while and resize infrequently. When revisions coincide with probability moves, every period of mis-sizing carries risk, so a holder minimising the combination of residual risk and trading costs resizes more often, paying spreads and fees on more trades. A revision that arrives in the same jump as a probability move cannot be hedged by resizing at all. Even with prompt resizing, a fixed-claim hedger's wealth also moves by the outcome probability times each impact revision, whereas an impact claim fixes that exposure in advance. The substitute's cost and risk therefore grow with impact turnover and with how strongly impact revisions coincide with probability moves.  

<div data-viz="impact-rebalancing">Interactive figure, viewable on distbit.xyz: how a hedge made of a fixed number of outcome claims gains or loses when news revises the event spread, compared with an impact claim.</div>  

This approach is adequate when impact volatility is small, or when material impact revisions occur during periods of low probability volatility. Impact estimates can remain volatile when an election's expected policy consequences change with projected governing margins, a court case's expected remedy changes during proceedings, or analysis of a protocol proposal reveals a bug or previously missed economic interaction.  

An impact claim removes this rebalancing basis at settlement by adjusting its payment with the spread. It also gives speculators a direct way to profit from forecasting the impact estimate, allowing them to supply the other side of trades demanded by hedgers.  

## Why ordinary conditional futures do not provide this exposure  

An ordinary conditional asset future has a different underlying: the asset's price under one outcome, not the difference between its prices under two outcomes. Combining ordinary conditional futures therefore does not reproduce an impact future's exposure.  

Suppose a trader goes long the asset through a future conditional on outcome A and shorts an equal amount through one conditional on outcome B. Only the future associated with the realised outcome settles, while the other settles to zero. The pair therefore pays `+settlement_spot` under outcome A and `-settlement_spot` under outcome B, rather than the pre-resolution spread `price_a - price_b`. Its value depends on which outcome occurs and on the asset's full price level. It consequently neither isolates the event spread for speculation nor cancels an asset holder's outcome-contingent value difference while preserving their other price exposure.  

The trader can exit before resolution, but the position remains exposed to changes in outcome probabilities and to asset-price movements unrelated to the event until it is closed. For a long-running election market, a Bitcoin move caused by interest rates, regulation, or macro conditions can dominate the PnL of a trader who only intended to speculate on the event spread.  

Nor does pairing one conditional future with spot solve the problem. A trader might buy the asset in the outcome-A conditional market and short an equal amount in the spot market, but the resulting difference, `price_a - spot`, still does not isolate the event spread. Let `probability_a(t)` be the market-implied probability of outcome A. One unit of the asset is equivalent to one unit paid only if A occurs plus one unit paid only if B occurs, so spot reflects the probability-weighted average of the conditional prices. This pricing identity is assumed throughout:  

`spot(t) = probability_a(t) · price_a(t) + (1-probability_a(t)) · price_b(t)`.  

It follows that:  

`price_a(t) - spot(t) = (1-probability_a(t)) · (price_a(t) - price_b(t))`.  

The multiplier `(1-probability_a(t))` collapses as outcome A approaches certainty. The conditional-to-spot difference therefore approaches zero even if the counterfactual spread between outcomes A and B remains large.  

## Is this relevant to futarchy (decision-markets) or only to passive event markets?  

The three broad applications of event-related markets are speculation, hedging, and information production for decisions, often called InfoFi. Impact futures support InfoFi when an information buyer subsidises a market to learn an event's expected effect on an asset price.  

The same estimate can be inferred from conditional-market prices, but a trader who corrects those prices must accept event-probability and asset-level risk or manage additional hedge positions. An impact future instead gives direct exposure to changes in the spread through one position. This reduces unwanted exposure and position management, may be more intuitive to speculators, and more directly matches hedgers' demand for protection that scales with the estimated impact. These advantages can reduce the subsidy required to attract participants.  

For information production, impact futures are most valuable when the sponsor does not control the event, or controls a decision but wants market input substantially before acting. An election, court judgment, war, or protocol upgrade may remain unresolved for months. A board or protocol may likewise want to estimate a decision's impact well before committing to it. With conditional futures alone, traders bear interim variance from the asset's full price level until the comparison is read or the event resolves. Unrelated asset-price moves can therefore exceed the repricing caused by the event or proposal. An impact future instead isolates changes in the conditional spread during that interval.  

Futarchy is narrower because the sponsor can close the market and make the decision at the same cutoff. A conditional-only design can approximate impact exposure if its trading interval is short enough that proposal-related repricing dominates unrelated asset movement. A trader can then take an unhedged position in the conditional market they consider mispriced. Impact futures therefore materially benefit futarchy only where satisfying this condition would require an impractically short trading window. Plausibly, most current asset-futarchy markets would need such a short window. [MetaDAO](https://docs.metadao.fi/governance/markets), for example, uses a three-day conditional trading period, but over several days unrelated factors can move an asset by more than the percentage impact of most proposals.  

Faster AI analysis and price updating make shorter windows more workable, all else equal. When price discovery fits inside a window short enough to keep unrelated movement immaterial, a conditional-only design offers comparably simple exposure without adding an impact future to those conditional markets. If the market must remain open longer, only an impact future isolates exposure to the event spread. It still cannot trade after the decision makes one outcome unrealised, so it cannot provide proposal-specific exposure beyond the decision cutoff.  

Impact futures can also affect futarchy indirectly. Because they offer a more attractive way to trade an event's impact than conditional futures, they should increase demand for impact markets on decisions, and with it the creation of decision-conditional markets by parties other than the decision makers. Once such markets gain credibility, they could increasingly influence the decisions they price, in the way decision makers now increasingly refer to prediction markets that were created with traders as the target audience.  

Decision-conditional impact futures are better settled from conditional markets than from the event-beta index described later. That index needs the outcome to remain uncertain until shortly before resolution, while a decision that follows the market's own estimate stops being uncertain once that estimate becomes decisive.  

## The first design: make both outcome legs settle  

One way to avoid creating a new contract is to change how the two conditional futures settle. The first impact-futures design tried this, turning the paired conditional-asset trade into an outcome-independent spread position. A trader would go long the asset future conditional on outcome A and short the asset future conditional on outcome B. If both legs retained a terminal value under either outcome, their difference could equal the event spread regardless of the resolution. The pair would support speculation on the spread, and either leg held in place of the asset would hedge it.  

Let `endogenous_spread_TWAP` be a pre-resolution time-weighted average of:  

`price_a(t) - price_b(t)`.  

The proposed settlement rule was:  

- under outcome A, settle the A leg to `settlement_spot_a` and the B leg to `settlement_spot_a - endogenous_spread_TWAP`;  
- under outcome B, settle the B leg to `settlement_spot_b` and the A leg to `settlement_spot_b + endogenous_spread_TWAP`.  

The leg matching the realised outcome is anchored to that outcome's observed spot price. Because the other outcome is not observed, the design assigns its leg a synthetic value offset by the spread. The two legs therefore cease to be ordinary conditional futures: each has a terminal value under both outcomes. For example, suppose Bitcoin settles at `$110,000` if A occurs and at `$100,000` if B occurs, consistent with a `+$10,000` spread. Under A, the A leg is anchored to `$110,000` and the B leg is assigned `$100,000`. Under B, the B leg is anchored to `$100,000` and the A leg is assigned `$110,000`. The A-minus-B position is worth `+$10,000` in either case.  

## Why the first design is circular  

The design defines `endogenous_spread_TWAP` from the pre-resolution spread between the A and B prices. It then uses that average to determine the terminal values of those same two claims. The prices determine the average, while the average determines the values that the prices anticipate.  

Suppose traders coordinate on an expected spread of `$10,000`. The settlement rule then gives the two claims a `$10,000` terminal spread, which validates prices with a `$10,000` spread, so the oracle reports an `endogenous_spread_TWAP` of `$10,000`.  

The same loop works for `$5,000`, `$20,000`, or any other feasible constant spread. Each expected value can make itself correct because the settlement rule turns that expectation into the claims’ terminal payoff difference. Nothing outside the two markets selects one of those values as the event spread.  

The design therefore has many self-consistent fixed points rather than one market-discovered value. Making both legs settle in both worlds solves the outcome-dependent payoff problem only after the spread is known; it does not provide a non-circular way to determine it.  

## An independent impact-spread index from conditional markets  

An oracle can derive an event-spread index from conditional markets that settle independently of the impact future. When conditional markets exist for both outcomes, the index is their direct difference, `price_a(t) - price_b(t)`, and needs neither spot nor outcome probability. These quotes are forward-looking market prices for the quantity being indexed. Unlike a mechanical estimate from a short series of probability and spot changes (described below), they aggregate traders' forecasts without requiring settlement to extract the spread from a small number of observations. Their main practical cost is the need to create and support a sufficiently liquid conditional-asset market for each outcome during the oracle's observation window.  

Spot and outcome probability make one of those markets unnecessary. Under the pricing identity above, a single conditional quote implies the full spread. If only the outcome-A market exists, its implied event-spread estimate is:  

`outcome_a_implied_spread(t) = (price_a(t) - spot(t)) / (1-probability_a(t))`.  

If only the outcome-B market exists, the estimate is:  

`outcome_b_implied_spread(t) = (spot(t) - price_b(t)) / probability_a(t)`.  

These estimators are needed only when one market is missing. If both quotes exist, weighting the two estimates by `1-probability_a(t)` and `probability_a(t)` cancels spot and recovers the direct difference exactly, so the extra inputs add sources of error without adding information.  

Amplification by a small probability is the primary trade-off of the single-market design. Suppose `probability_a = 5%` and the true event spread is `$10`. The difference `spot - price_b` is only `$0.50`, so the outcome-B-derived estimate recovers `$10` by dividing by `0.05`. A `$1` error in either input therefore becomes a `$20` error in the estimated spread.  

The outcome-A calculation has much less amplification: `price_a - spot` is `$9.50`, and dividing by `0.95` again produces `$10`, while a `$1` input error changes the estimate by only about `$1.05`. Its weakness is the source market. A claim paying `$1` under the 5% outcome is worth only about `$0.05`, so the same nominal liquidity commits much less economically valuable capital than it does under the 95% outcome. This makes the quote less robust. Choosing which outcome's market to create therefore balances the economic value of its liquidity against the error amplification of its estimator.  

<div data-viz="impact-amplification">Interactive figure, viewable on distbit.xyz: how a one-dollar input error grows in each single-market estimate of the spread as the outcome probability approaches zero or one.</div>  

The baseline accepts observations only while `probability_a(t)` is between `minimum_probability` and `maximum_probability`. This is the permitted probability band. The band excludes near-extreme probabilities because event-market and conditional-market prices can become unreliable there and therefore unsuitable for impact settlement. A conditional trade is undone if its condition fails, so a trader whose capital costs `c` corrects an error only once it exceeds `c / probability_a` in outcome A's market or `c / (1-probability_a)` in outcome B's. The index can therefore be wrong by their sum, `c / (probability_a · (1-probability_a))`: `4c` at 50%, `6c` at 20% and `11c` at 10%. A narrower band limits this error but is more often left before enough eligible time accrues. On 87 votes and central-bank meetings in 2026, 20% to 80% balanced the two best. An eligible observation samples all of the index's inputs at the same timestamp while probability is within that band.  

The oracle uses the first `observation_duration` of cumulative eligible time after a start fixed in advance, such as three days before a vote closes. Ineligible periods are skipped. The most recent eligible time before resolution does not qualify. It is known to be the most recent only once probability has left the band for good, and the direction in which it left is evidence about the outcome. On 256 Polymarket events in 2026, the favourite in the last 24 eligible hours was priced at 71% on average and won 79% of the time. The exact safeguards governing disconnected or stale observations remain implementation details to be worked out.  

Define `impact_TWAP` as the pre-resolution time-weighted average of the index over that eligible observation window. Under this index, `terminal_impact` is `impact_TWAP`.  

### Settling only some impact futures from conditional markets  

The conditional markets need not run for an impact future's whole life, or even exist for every impact future. They can be launched when a disclosed heuristic indicates that the outcome probability is about to leave the permitted band, or that resolution is near, and run only long enough to supply `impact_TWAP`. The observation window starts when they launch. If they are not deployed, or too little eligible time follows before resolution, the impact future instead settles to its own TWAP over the last `observation_duration` of eligible time before that start. Its later prices are excluded because the anchor weakens as conditional settlement becomes unlikely, well before it becomes impossible, and a trader who expects the window to fail could set the settlement price.  

While an impact future is live, it needs only a meaningful chance of being settled from the conditional spread. Traders then price it as a forecast of that spread. If conditional settlement occurs with chance `q` and the price stays at `x`, expected settlement is `q · spread + (1-q) · x`, which equals `x` only when `x` is the spread. A lower chance of conditional settlement gives traders a weaker incentive to correct a mispriced quote, so the chance trades the cost of deploying conditional markets against the strength of the anchor. Whether to deploy them must follow a rule fixed in advance, such as a random draw, rather than depend on the impact future's price.  

<div data-viz="impact-fixed-point">Interactive figure, viewable on distbit.xyz: expected settlement against the price traders coordinate on, for any chance of conditional-market settlement.</div>  

[Self-resolving prediction markets](https://arxiv.org/abs/2306.04305) are related but use a different mechanism. They stop at a random step and score each forecast against a later forecast from the same market, without consulting any external source. Here, the external conditional spread settles the impact future whenever it is available, and the market's own TWAP is a fallback.  

## A self-contained index from event beta  

Conditional-asset quotes are not the only possible independent input, although the conditional-market index remains the simpler, lower-variance baseline. An oracle can instead estimate impact from joint changes in the event probability and the spot price.  

Spot is a probability-weighted average of the two conditional prices, so it lies between them, at a position set by the outcome probability. If the conditional prices stay fixed, a one-percentage-point move in probability toward outcome A moves spot one percent of the way from `price_b` to `price_a`. With conditional prices of `$110,000` and `$100,000`, a move in probability from 40% to 41% raises spot from `$104,000` to `$104,100`. Dividing the `$100` spot move by the `0.01` probability move recovers the `$10,000` spread. Over a short interval in which the two conditional asset values remain stable, the spot-pricing identity therefore implies:  

`change_spot(t) ≈ impact(t) · change_probability_a(t)`.  

<div data-viz="impact-spot-average">Interactive figure, viewable on distbit.xyz: spot as a probability-weighted average of the two conditional prices.</div>  

The slope of that relationship can be estimated as:  

`event_beta = covariance(change_probability_a, change_spot) / variance(change_probability_a)`.  

Beta, rather than correlation, is the relevant quantity because it retains units of asset-price change per unit probability change. This index requires an event-probability market and a spot oracle, but no conditional-asset market. It can therefore supply the settlement input for both unconditional speculative claims and outcome-conditional hedging claims when creating liquid conditional-asset markets would be uneconomic.  

Robin Hanson's [shock response futures](https://www.overcomingbias.com/p/shock_response_html) are an early version of this design. They settle on the ratio of the election-day change in a market estimate of some outcome to the election-day change in a candidate's win probability: an event beta measured over a single interval. When that interval runs from before voting until after the result is known, it ends with the resolution jump used by the settlement rules below.  

Like the conditional spread, the event beta is associational. Hanson argues that shock responses avoid decision selection bias because speculators average over other influences on the outcome. That holds for influences independent of the probability shock, but not for a hidden state that moves both. Suppose such a state makes Republicans more likely to retain control and raises the asset price, while the result has no causal effect on it. As election-night evidence reveals the state, it raises both the probability of Republican control and spot, so the shock response to Republican control is positive even though that control would change nothing. This contribution is systematic in the contract's settlement, so speculators cannot average over it, and accurate traders must price it in.  

A beta measured over intermediate probability changes can also differ from the conditional spread itself. Spot and probability are traded prices, so each has zero expected change. A conditional value has zero expected change only given its own outcome. Across both outcomes, news that changes an outcome's probability can also change the conditional values, including the outcome's severity, and those changes move spot by their probability-weighted average. A slope fitted over intermediate changes therefore includes this co-movement as a systematic component rather than as noise. In the hidden-state example, suppose the state is equally likely to be favourable or unfavourable, moves the probability of Republican control from 50% to 80% or 20%, and sets the asset price at `$110` or `$100` regardless of the result. Given Republican control, the favourable state has an 80% chance, so the conditional values before the evidence are `$108` with Republican control and `$102` without: a spread of `$6`, although the causal effect is zero. The evidence moves spot by `$5` and probability by 30 percentage points, so the beta measured over it is about `$16.67`.  

<div data-viz="impact-hidden-state">Interactive figure, viewable on distbit.xyz: the causal effect, the conditional spread and the event beta when a hidden state moves both the outcome probability and the asset price.</div>  

The resolution jump avoids this co-movement. It conditions on the realised outcome, and under that outcome each conditional value is by definition the market's expected post-resolution spot. Changes before resolution can still be used if they are summed through the jump, as the covariation index at the end of the next section does.  

The beta also recovers the event spread only insofar as the observed correlation regime persists and the probability and spot observations are synchronised. A market settlement rule that reduces random variance cannot remove bias caused by violations of these assumptions.  

### Freshness versus measurement variance  

A longer beta window contains more observations and reduces sampling variance, but it estimates the time-weighted average relationship across the regimes in that window. It is not a market forecast of the relationship that will prevail near resolution. If traders anticipate a change in the beta regime as the event approaches, a precisely measured historical beta can still be systematically wrong for the event spread they want to trade. A longer window also does not remove the co-movement described above.  

A short window close to resolution better targets the event-specific regime, but contains fewer probability changes and gives unrelated spot movements more influence. This creates a measurement-level bias-variance trade-off: freshness reduces historical-regime bias while increasing sampling noise and lowering the cost of manipulation. The limiting case is the resolution jump: the change in spot from an observation shortly before resolution until the outcome becomes known, divided by the change in probability to zero or one. As explained above, its expected value is the conditional spread at that earlier observation, provided the observation is chosen without hindsight. It is also a single, noisy observation. The settlement rules described below use the resolution jump and reduce the effect of this noise, allowing the index to rely on fresh observations rather than data from older, less relevant regimes. A short pre-resolution beta window does not escape the co-movement bias; the covariation index at the end of the next section uses pre-resolution observations without it.  

## Variance-reduced settlement from forecast errors  

The resolution-jump beta can determine settlement directly, but that transmits all of its measurement noise into the payoff. It can instead act as an external error signal for the impact market's own forecast. Settlement uses a reference observation before resolution, chosen by the rule given below. Let `market_impact_TWAP` be the time-weighted average, over a window ending at the reference observation, of the full-spread estimate implied by the impact claims' own dollar quotes: the sum of the two outcome-conditional claims' quotes, the unconditional claim's quote, or a single outcome-conditional claim's quote divided by its outcome's probability. Together with `pre_event_spot` and `probability_a`, both recorded at the reference observation, it implies the following branch forecasts. They are the conditional values that spot and probability would imply if the spread were `market_impact_TWAP`:  

`forecast_price_a = pre_event_spot + (1-probability_a) · market_impact_TWAP`.  

`forecast_price_b = pre_event_spot - probability_a · market_impact_TWAP`.  

Let `settlement_spot` be the first spot observation after resolution. If outcome A occurs, define `oriented_forecast_error` as `settlement_spot - forecast_price_a`. If outcome B occurs, define it as `forecast_price_b - settlement_spot`. The reversed sign under B makes a positive error mean that `market_impact_TWAP` understated the spread under either outcome.   

The reference observation must be fixed by a rule that uses only information available when it occurs (a stopping time), such as the first eligible observation at or after a scheduled time, with settlement to `market_impact_TWAP` if none occurs before resolution. The last eligible observation does not qualify. It is known to be the last only once probability has left the band for good, and the direction in which it left is evidence about the outcome: the outcome toward which probability moved is likelier than the recorded probability says. In a simple simulation, on paths where the recorded probability of A averaged 82%, A occurred more than 90% of the time. The rules below that rely on the recorded probability as the outcome's frequency then fail: the reliability-weighted rule corrected less than half of a mispricing instead of all of it. The statewise rule is correct within each outcome separately, so it survives unless later news moves probability and the asset together, which biases it too.  

News that reaches the market between the reference observation and `settlement_spot` can change the outcome's probability and its severity together. Its contribution to the forecast error still has zero expectation given either outcome: each conditional value at that observation is the market's expectation of `settlement_spot` under that outcome, so it already reflects any expected correlation between probability and severity revisions. Such news therefore adds variance to settlement under each rule below without changing its expected value. The added variance grows with the time between the reference observation and resolution, and motivates a lower gain on the error signal, as defined below, so that it moves the final payoff less.  

Suppose outcome A has 90% probability, pre-event spot is `$100`, and `market_impact_TWAP` is zero. If the true conditional values are `$101` under A and `$91` under B, their probability-weighted average is `$100` and their spread is `$10`. The oriented forecast error is `$1` under A and `$9` under B. The following rules allocate that error differently.  

### Choosing the correction rule  

Each rule below sets `terminal_impact` to `market_impact_TWAP` plus the oriented forecast error multiplied by a weight for the realised outcome, `weight_a` or `weight_b`. The expected oriented error is `(1-probability_a) · (true_impact - market_impact_TWAP)` under A and `probability_a · (true_impact - market_impact_TWAP)` under B, so expected settlement is:  

`market_impact_TWAP + gain · (true_impact - market_impact_TWAP)`, where `gain = probability_a · (1-probability_a) · (weight_a + weight_b)`.  

The gain sets how much of a mispricing settlement corrects, and the split between the two weights sets how much noise settlement carries. Any positive gain makes the true impact the only constant price consistent with settlement, which removes the first design's many self-consistent prices.  

Full statewise correction divides the A error by `1-probability_a` and the B error by `probability_a`. Its gain is one, and `market_impact_TWAP` cancels out of settlement, so it is the direct resolution-jump beta. In the example, the A settlement correction is `$1 / 10% = $10`, while the B correction is `$9 / 90% = $10`. Either outcome therefore produces the correct impact in conditional expectation.  

When A was already 90% likely, its resolution increases its probability by only 10 percentage points, from 90% to 100%. A `$10` error in the estimated impact therefore appears as only a `$1` error in the predicted A-conditional asset price: 90% of A's effect was already incorporated into spot. To recover the full `$10` spread error from that `$1` observation, the statewise rule divides it by the remaining 10% probability change.  

The division also scales unrelated movements. If news, noise, or manipulation adds another `$1` to the observed A price, the inferred impact becomes `$20` rather than `$10`: the extra `$1` becomes a `$10` impact-estimation error under the outcome that occurs 90% of the time. Under B, the same `$1` of noise changes the estimate by only about `$1.11`, because the observed price delta is divided by a 90-percentage-point probability move. Statewise correction supports an outcome-specific hedge, but gives the greatest leverage to the common outcome's lowest-signal observation.  

The weights also pass into hedges. A claim that pays under outcome A moves with spot by its A weight after the reference observation, so a hedger short one such claim takes on that multiple of any unrelated spot noise in that interval: tenfold under statewise correction at 90%. A hedge therefore works best with the claim whose outcome carries the smaller weight: the outcome-B claim under statewise correction, and the outcome-A claim under the reliability weighting below.  

Reliability-weighted unconditional correction instead divides the A error by `probability_a` and the B error by `1-probability_a`. Its gain is also one. In the example, settlement is corrected by about `$1.11` under A and `$90` under B, whose probability-weighted average is `$10`. When `market_impact_TWAP` is accurate, both branch forecasts are also accurate, so inverse weighting applies only to the unpredictable residual around the realised outcome's forecast rather than to the whole move from spot. This forecast-plus-weighted-residual structure is analogous to [augmented inverse-probability weighting](https://en.wikipedia.org/wiki/Inverse_probability_weighting) in statistics. It also shifts leverage away from the small, relatively noisy price delta observed when an already-likely outcome resolves. When absolute residual noise is equal across outcomes and `market_impact_TWAP` is close to the true impact, weights in this proportion, `gain / probability_a` under A and `gain / (1-probability_a)` under B, minimise the noise contribution to ex ante settlement variance for any given gain.  

Probability is only one reliability heuristic. Liquidity, observed volatility, oracle dispersion, and time synchronisation can imply different weights. The contract must specify its rule in advance rather than derive a weight from the realised error magnitude. Even with an appropriate rule, reliability weighting creates rare, extreme settlements, and each outcome's conditional expected settlement is correct only when `market_impact_TWAP` is. It is therefore better suited to an unconditional speculative claim than to a hedge that depends on accuracy in one specified outcome.  

Lowering the gain trades anchoring for noise. Unweighted correction adds `oriented_forecast_error` directly to `market_impact_TWAP`, without dividing it by either probability:  

`terminal_impact = market_impact_TWAP + oriented_forecast_error`.  

In the example, the correction is `$1` under A and `$9` under B, so its expected value is only `$1.80`. Its gain is `2 · probability_a · (1-probability_a)`, so more generally:  

`expected_correction = 2 · probability_a · (1-probability_a) · (true_impact - market_impact_TWAP)`.  

This rule does not make settlement's conditional or unconditional expected value equal the correct impact whenever the market TWAP is wrong. It instead gives the market a low-gain external error signal without amplifying random oracle noise or creating deliberately extreme tail corrections. Its positive gain still makes the true impact the unique frictionless fixed point while both outcomes have nonzero probability, although market frictions can overwhelm the weak alignment incentive near extreme probabilities. Splitting the same gain in reliability-weighted proportion, with weights `2 · (1-probability_a)` under A and `2 · probability_a` under B, gives the same expected correction with lower noise variance at every probability except 50%, where the two rules coincide. At 90%, its noise variance is 36% of the unweighted rule's, and no weight exceeds two. When `market_impact_TWAP` is far from the true impact, it instead moves more of the correction into the rare outcome.  

The occasional conditional-market settlement described earlier suggests another alternative: settle to the market's own TWAP in most cases and to a gain-one rule in randomly selected cases. That also anchors expected settlement, but concentrates the oracle's variance in the selected settlements: at the same expected gain, it carries more noise variance than applying that gain to every settlement. Occasional settlement suits the conditional-market index because deploying its source markets is costly, whereas the resolution jump is observed for every event.  

The choice is therefore of a gain and a split. A gain of one anchors expected settlement exactly, but even the reliability-weighted split leaves noise variance that grows without bound as probability approaches either extreme, and concentrates it in rare, large settlements. The statewise split instead makes each outcome's expected settlement correct for outcome-specific hedges, at the cost of amplifying noise in the common outcome. A lower gain reduces noise and tail size but corrects only part of a mispricing, weakening traders' incentive to correct it. No rule based on the single jump simultaneously guarantees exact expected-value anchoring, low ordinary variance, and limited rare-state corrections. With a gain of one, a rule linear in `settlement_spot` must have slopes under A and under B that differ by `1 / (probability_a · (1-probability_a))`. If each outcome adds noise of variance `noise_variance` to `settlement_spot`, settlement's noise variance is therefore at least `noise_variance / (probability_a · (1-probability_a))`, and the reliability-weighted split attains that minimum.  

<div data-viz="impact-correction-rules">Interactive figure, viewable on distbit.xyz: the gain and noise variance of the four correction rules at any outcome probability.</div>  

### Using every interval up to resolution  

A beta divides the co-movement realised in its window by the probability variation realised in the same window, so it recovers the spread only if the two accrue in proportion. Dividing instead by the probability variation expected over the whole path to resolution removes the bias. Treat the outcome as the final value of `probability_a`, one if A occurs and zero otherwise, and `settlement_spot` as the final value of spot. Given what is known at time `t`, the conditional spread is the slope of a regression of `settlement_spot` on the outcome: their covariance divided by the outcome's variance, `probability_a(t) · (1-probability_a(t))`. Because probability and spot both have zero expected change, their changes in different intervals are uncorrelated. The covariance is therefore the expected sum of `change_probability_a · change_spot` over every interval from `t` through the resolution jump, and the variance is the expected sum of squared probability changes over the same intervals.  

In the hidden-state example, the expected covariance before the evidence is `0.25 · $6 = 1.5`. The evidence delivers all of it, but only `0.09` of the `0.25` probability variance, hence the beta of `$16.67`. The remaining `0.16` arrives at resolution with no spot move, because the result has no effect on the asset. Summing the products through resolution and dividing by `0.25` gives `$6` on every path. The resolution jump measured from the same point also averages `$6`, but settles at `+$10` or `-$10`. A beta whose window includes the resolution jump but still divides by realised probability variation averages about `$9.64`.  

This gives a covariation index. Fix a starting observation by the same no-hindsight rule as the reference observation. Sum `change_probability_a · change_spot` between consecutive eligible observations from it through the first post-resolution observation, so that any stretch outside the band enters as a single interval, and divide by `probability_a · (1-probability_a)` at the start. The index's expected value is the conditional spread at the start, whatever the co-movement. Spot noise in each interval is weighted by that interval's probability change rather than by the whole move to zero or one, so spot movement during quiet stretches adds little.  

As an error signal on the market's forecast, with `market_impact_TWAP` taken from quotes up to the start, settlement can take two forms. The first is `terminal_impact = (1-gain) · market_impact_TWAP + gain · covariation_index`. The second subtracts, interval by interval, the spot move that a spread equal to `market_impact_TWAP` would predict:  

`terminal_impact = market_impact_TWAP + gain · sum(change_probability_a · (change_spot - market_impact_TWAP · change_probability_a)) / (probability_a · (1-probability_a))`.  

Both have expected value `market_impact_TWAP + gain · (spread at the start - market_impact_TWAP)`. With a single interval, the second form is the reliability-weighted rule, and while the spread is stable and `market_impact_TWAP` is close to it, the second form has the lower variance. When the spread moves with probability, its subtraction adds variance instead: with `market_impact_TWAP` exactly `$6` in the hidden-state example, the second form settles at `$8.88` or `-$5.52`, against `$6` on every path for the first. The second form also counts noise in probability quotes, such as bid-ask bounce, as probability variation, which biases settlement toward zero, and a manipulator can exploit this by oscillating probability alone. The index stays unbiased on any sampling grid fixed in advance, so the contract can limit both effects by sampling on a coarse calendar grid of tens of intervals rather than thousands, never triggered by the probability feed itself.  

The resolution jump must stay in the sum. Stopping at an earlier observation leaves `probability_a · (1-probability_a) · impact` at that observation unaccounted for, and spot and probability cannot reveal it, because news that widens the spread without changing its probability-weighted average moves neither. Measured from the instant before a single-step resolution, the index is therefore no better than the rules above. Its advantage comes from an earlier start at a mid-range probability, where division amplifies noise less and pre-resolution moves carry part of the signal. The cost is settling on an earlier spread, which the claim then forecasts instead of the spread just before resolution.  

The index targets the conditional spread, so it inherits the associational limitation above: in the hidden-state example it settles to `$6`, not the zero causal effect. Each outcome's conditional expected settlement is correct only under the second form with an accurate `market_impact_TWAP`, so the index suits unconditional speculative claims better than outcome-specific hedges. The index also needs the probability quote to behave as a fair price in every interval, not only at the start: favourite-longshot bias or temporary price pressure from hedgers distorts the intermediate terms, which the single jump never uses. Lagged or unsynchronised probability and spot feeds bias the realised covariation toward zero unless each interval is much longer than the delay between them. Multiplying each probability change by the spot change over a wider window, from a few hours before the interval to a few hours after it, removes this bias for delays shorter than those hours. Spot changes outside the interval are uncorrelated with the probability change unless one feed lags, so the wider window adds noise but no bias. Without it, a manipulator who moves probability and spot together adds to the sum on both the push and its reversal, so round trips accumulate rather than averaging out as they would in a TWAP, and a manipulated print at the start shifts the denominator.  

These rules reduce non-adversarial measurement noise; they are not manipulation-resistance mechanisms. A manipulator can influence `market_impact_TWAP` and may also influence the probability or spot inputs. The choice of oracle safeguards remains a separate problem.  

## Deriving the unconditional impact future  

An unconditional impact future is a claim that settles to `terminal_impact` whichever outcome is realised. It provides a direct way to speculate on the direction and magnitude of the market-implied event spread, but is not useful for transferring the outcome-contingent risk described above.  

The instrument does not need its own market. A wrapper can bundle matched same-direction positions in the two outcome-conditional impact claims. Exactly one claim pays after resolution, so a long bundle settles to `terminal_impact` under either outcome. A short bundle has the inverse payoff, and the sum of the two claims' quotes is the bundle's quote. This creates the unconditional instrument and its quote from the contracts already used for hedging; a separate order book would duplicate the same payoff and split liquidity across markets.  

A wrapper inherits the dollar spread of the hedging claims. That suits hedging a fixed number of asset units, but leaves speculators exposed to the asset's price level under the multiplicative dynamics typical of financial assets: if both conditional prices double for unrelated reasons, the dollar spread doubles too, while the spread as a percentage of spot is unchanged. The best speculative impact market may therefore be a separate instrument that settles to a percentage spread rather than a wrapper of the conditional hedging claims, at the cost of bootstrapping a new market instead of reusing the hedging markets' liquidity.  

## Liquidity and bootstrapping  

Impact futures still face the liquidity bootstrapping problem common to new instruments: traders and market makers hesitate to participate until they expect sufficient opposing flow and market depth.  

The number of new markets a deployment must bootstrap depends on its settlement index and on which impact products it offers. Hedging only requires one outcome-conditional impact market. Speculation only requires one unconditional impact market. Offering both requires the two outcome-conditional impact markets, which the wrapper bundles into the unconditional claim. The last three columns below give the total number of new markets, assuming a liquid event market already exists:  

| Settlement index                                 | Conditional asset markets | Hedging only | Speculation only | Both, via the wrapper |  
| ------------------------------------------------ | ------------------------- | ------------ | ---------------- | --------------------- |  
| Direct spread of two conditional markets         | 2                         | 3            | 3                | 4                     |  
| One conditional market with spot and probability | 1                         | 2            | 2                | 3                     |  
| Event beta from spot and probability             | 0                         | 1            | 1                | 2                     |  

Conditional futures alone require the two conditional asset markets. The event-beta index with both impact products therefore needs no more new markets than conditional futures, and removes the need to bootstrap conditional asset markets, although the event and impact-future markets must still become liquid. A separate percentage-spread speculative market adds one market to the hedging-only count. Where no liquid event market exists, every deployment needs one more market. Decisions that follow the market's own estimate need one of the first two rows, as the futarchy section notes.  

The wrapper avoids a separate order book for the unconditional payoff, while sponsor subsidies can compensate traders for producing information. Settling only some impact futures from conditional markets reduces the cost of deploying the conditional markets that the first two rows require. More direct speculative exposure and a closer fit with hedgers' needs may also make impact futures easier to bootstrap than conditional futures. These features reduce particular liquidity costs but do not provide a general solution. The strongest initial markets would combine existing event and spot liquidity with natural hedging demand, divergent impact estimates, a subject people want to argue about, or a sponsor willing to fund price discovery.  

## The capital-efficiency limitation  

Regardless of its index, a hedge still uses outcome-conditional impact claims. Under full collateralisation, the two claims for one event can share collateral, but that collateral cannot back claims for other events. A self-contained beta index removes the need for liquid conditional-asset source markets, not this collateral requirement.  

This is especially costly for rare events with large potential impact, such as a stablecoin depeg, protocol exploit, or material court judgment. A claim with one dollar of maximum payout still locks one dollar when its outcome trades at five cents; ten such markets lock ten dollars even though few are expected to pay.  

## Portfolio-insured collateral for low-probability outcomes  

The [shared-collateral design for highly improbable events](https://ethresear.ch/t/prediction-market-design-for-betting-on-many-highly-improbable-events/8280/) illustrates the problem with pooling claims for rare outcomes directly. If several bundled rare outcomes are realised, each associated token pays one divided by the number realised. Its raw price is therefore not the probability of its associated outcome, a conditional market collateralised by it inherits the same multiplicity exposure, and the bundle cannot settle until every included question has resolved. These claims cannot enter the ordinary two-outcome oracle unchanged.  

Instead, [portfolio-insured minting](https://distbit.xyz/insured-prediction-market-minting/) keeps each outcome claim isolated and moves diversification to an insurance provider's balance sheet. The provider issues undercollateralised claims for selected low-probability outcomes across a risk-assessed portfolio. Each claim pays one dollar when its market resolves to its associated outcome and zero under the alternative outcome, regardless of resolutions elsewhere, so different markets can resolve independently.  

Portfolio-insured outcome claims can collateralise the outcome-conditional impact claims and, in the conditional-market index designs, the conditional-asset source markets; the event-beta design does not require the latter. The impact oracle takes `probability_a(t)` from the secondary-market price of the outcome-A claim, not the provider's premium-inclusive mint quote. Because the claims retain standard payoffs, the ordinary two-outcome decomposition applies without the cross-market multiplicity adjustment required by the shared-collateral design.  

Across a portfolio, insured minting can supply these claims without locking a separate fully collateralised dollar behind every low-probability outcome. It reduces the capital cost of betting against overpriced low-probability claims and therefore, ceteris paribus, improves their pricing accuracy. It also makes more outcome claims available as collateral for conditional impact contracts and, when used, conditional-asset source markets. These improvements support a wider eligible probability band than the separately fully collateralised design, and reduce hedging costs.  

If you found this interesting, have feedback or are working on something related, let's meet: [email: me@distbit.xyz](mailto:me@distbit.xyz), [twitter (@distbit0)](https://twitter.com/distbit0), or [20m call](https://cal.com/distbit/call?duration=20)