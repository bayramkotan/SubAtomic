# subatomic-rs

SubAtomic for Rust: an educational particle-physics toolkit with a zero-dependency CLI and library.

```bash
cargo install subatomic-rs
subatomic check "p -> e+ + pi0" --lang en
subatomic decay mu-
subatomic feynman compton
subatomic hadron u u d
```

```rust
let p = subatomic::parse_reaction("n -> p + e- + anti_nu_e").unwrap();
assert!(subatomic::check(&p.ins, &p.outs, None).allowed);
```

Source: <https://github.com/bayramkotan/SubAtomic>.
