---
articleUrl: https://distbit.xyz/algorithmic-stables-employ-collateral-that-derives-its-value-from-tvl-growth
author: distbit
category: blog
date: 2023-06-15 00:00
description: null
gist_url: https://gist.github.com/f817c78444ae4dd111b28c836d797804
headerImage: false
hidden: false
layout: post
live: true
published: true
tag:
- stablecoins
- defi
title: Algorithmic stables employ collateral that derives its value from tvl growth
---


 

Terra Luna and other algo-stables failed as a result of being collateralised by tokens whose value was derived from the growth of the stablecoin itself.  

The term collateral here is used to refer to the secondary token in each algo stable ecosystem which is minted when the stable's price falls below its peg. E.g. in the Terra Luna ecosystem the "collateral" in this sense was Luna. In other designs, such as Basis, the collateral is the bonds that are issued to incentivise stablecoin supply contraction.  

The mechanism by which they failed was that the market capitalisation of the collateral asset fell below the intended marketcap of the stablecoin.  

The reason most algorithmic stablecoins are prone to this occurring is that the value of their collateral is proportional to the expected rate of growth/derivative of the value of the stablecoin.  

Therefore if long term expected growth rate of the stablecoin becomes negative (i.e. users move to alternatives), the value of the collateral becomes very low or near zero (given it can not be negative). The collateral becoming ~worthless while the stablecoin still has a non-zero yet declining TVL is highly problematic for any stablecoin project that values its continued existence.   

<div data-viz="algo-stable-growth-collateral">Interactive figure, viewable on distbit.xyz: a stablecoin's TVL and its collateral's marketcap over time, where the collateral is worth nothing once growth is expected to turn negative while the TVL is still large.</div>  

Algorithmic stablecoins are on the most reflexive end of [the-collateral-price-reflexivity-continuum](/the-collateral-price-reflexivity-continuum).  

If you found this interesting, have feedback or are working on something related, let's meet: [email: me@distbit.xyz](mailto:me@distbit.xyz), [twitter (@distbit0)](https://twitter.com/distbit0), or [20m call](https://cal.com/distbit/call?duration=20)