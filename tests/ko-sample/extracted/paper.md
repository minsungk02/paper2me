# EchoMatch: Matching Sounds with Sentences

A made-up paper for testing. No real authors.

## Abstract

We match short sound clips with sentences. EchoMatch reaches 71.5 points on a made-up benchmark, which is 3.2 points higher than the baseline [1].

## 1. Introduction

Searching sounds with words is hard because clips and sentences live in different spaces [1, 2]. We place both in one space and compare them directly. The idea may not work for clips longer than 30 seconds.

![](images/fig1.png)

Figure 1. Overview of EchoMatch.

## 2. Method

The score between clip $i$ and sentence $j$ is the scaled dot product of their unit vectors [3].

$$
S_{ij} = \frac{a_i^\top b_j}{\tau} \tag{1}
$$

We set the temperature to 0.07 in every experiment.

Table 1. Results on the made-up benchmark.

<table><tr><td>Method</td><td>Score</td></tr><tr><td>Baseline</td><td>68.3</td></tr><tr><td>EchoMatch</td><td>71.5</td></tr></table>

## References

[1] A made-up reference. [2] Another one. [3] The last one.
