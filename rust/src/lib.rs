use fsrs::{FSRS, FSRS6_DEFAULT_DECAY, MemoryState, current_retrievability};

// Return two f32s as one WebAssembly i64. No host memory or callbacks required.
#[unsafe(no_mangle)]
pub extern "C" fn score(stability: f32, difficulty: f32, days: u32, rating: u32) -> u64 {
    let previous = (stability > 0.0).then_some(MemoryState { stability, difficulty });
    let Ok(states) = FSRS::default().next_states(previous, 0.9, days) else {
        return 0;
    };
    // Only the memory state leaves Rust. Woord keeps its existing schedule.
    let m = match rating {
        2 => states.hard,
        3 => states.good,
        _ => states.again,
    }.memory;
    (u64::from(m.difficulty.to_bits()) << 32) | u64::from(m.stability.to_bits())
}

#[unsafe(no_mangle)]
pub extern "C" fn recall(stability: f32, days: f32) -> f32 {
    current_retrievability(
        MemoryState { stability, difficulty: 0.0 },
        days,
        FSRS6_DEFAULT_DECAY,
    )
}
