/* Authored, deterministic content. No generation, network requests, or model training. */
const STORIES = [
  {
    name: 'The estimate that missed',
    title: 'Four minutes too confident.',
    story: [
      'You are helping check a small machine-learning model that estimates delivery times from trip distance.',
      'For a two-kilometre trip, it predicts <strong>24 minutes</strong>. The delivery actually takes <strong>20 minutes</strong>.',
      'The prediction is four minutes too high. The recorded trip is already over; changing the model cannot change what happened.',
      'Before adjusting anything, you need a way to tell whether a new prediction is better than the old one.'
    ],
    closing: 'What should count as an improvement?',
    question: 'What do we want the model to make smaller?',
    context: 'We need a measure of prediction error. Simply making the predicted time smaller could eventually make the prediction too low.',
    choices: [
      ['The distance recorded for the trip.', 'The recorded distance is an input from the trip. We want to improve the prediction, rather than rewrite the observation.'],
      ['A measure of how far the prediction is from the observed time.', 'Yes. We need a number that gets smaller as the prediction gets closer to the observed time.'],
      ['The predicted time, as much as possible.', 'A prediction of zero would be smaller, but it would miss the observed 20 minutes by much more. Closer is the goal.']
    ],
    correct: 1,
    given: 'A predicted time of 24 minutes and an observed time of 20 minutes.',
    find: 'A single number that measures the mismatch and becomes zero when the prediction matches the observation.',
    rule: 'For this experiment, use half the squared error: subtract the observed time from the prediction, square the difference, then divide by two.',
    worked: '24 minus 20 is 4. Squaring 4 gives 16. Half of 16 is 8. The current loss is 8; a perfect prediction for this trip would have loss 0.',
    why: 'Squaring makes either direction of error positive. The factor of one-half makes the derivative simpler later. This loss is an error score, not a duration in minutes.',
    bridge: 'Now we can say what “better” means. Next we need to know what the model can change.',
    notation: [
      ['L', 'Read: “loss.”', 'The error score we want to reduce. It is 8 for the current prediction.'],
      ['ŷ', 'Read: “y-hat,” meaning the prediction.', 'Here, the model predicts 24 minutes. The hat distinguishes a prediction from an observation.'],
      ['y', 'Read: “y,” meaning the observed value.', 'Here, the recorded time is 20 minutes.'],
      ['L = ½(ŷ − y)²', 'Read: “Loss equals half the squared difference between prediction and observation.”', 'Substitute the values: L = ½(24 − 20)² = ½ × 16 = 8.']
    ]
  },
  {
    name: 'The earlier setting',
    title: 'The number behind the number.',
    story: [
      'The team opens the tiny model to see how it produced 24 minutes. It makes its prediction in two stages.',
      'First, it multiplies the trip distance, <strong>2</strong>, by an adjustable setting currently at <strong>3</strong>. That produces an internal score of <strong>6</strong>.',
      'Then it multiplies that score by a second setting, currently at <strong>4</strong>. Six times four gives the prediction: <strong>24 minutes</strong>.',
      'You are asked to adjust the first setting. But it never touches the final prediction directly. It changes the internal score, which then changes the prediction.'
    ],
    closing: 'How much influence does that earlier setting have?',
    question: 'If the first setting rises from 3 to 3.1, with everything else held fixed, what happens to the prediction?',
    context: 'Follow the same two calculations. The route remains two kilometres and the second setting remains 4.',
    choices: [
      ['It rises by 0.8 minutes, to 24.8.', 'Yes. The internal score becomes 2 × 3.1 = 6.2. The prediction becomes 6.2 × 4 = 24.8.'],
      ['It rises by 0.1 minutes, to 24.1.', 'The change passes through two multiplications. The internal score rises by 0.2, and multiplying by 4 turns that into a 0.8-minute increase.'],
      ['It stays at 24, because only the last setting affects the prediction.', 'The last stage uses the internal score. Changing that score changes the final prediction too, even when the last setting stays fixed.']
    ],
    correct: 0,
    given: 'Distance 2. First setting 3. Second setting 4. The prediction is distance times first setting times second setting.',
    find: 'How much the prediction changes for each one-unit change in the first setting, while the distance and second setting remain fixed.',
    rule: 'Trace a change through both stages. The first stage multiplies it by 2; the second multiplies the result by 4.',
    worked: 'A change of 0.1 in the first setting changes the internal score by 0.2, then changes the prediction by 0.8. Divide 0.8 by 0.1: the prediction changes by 8 per unit of that setting.',
    why: 'The influences multiply: 2 times 4 is 8. For this linear model, that rate is constant. More complicated models may have rates that depend on their current values.',
    bridge: 'We have traced a parameter’s effect on the prediction. The last chapter connects that effect to the loss.',
    notation: [
      ['w', 'Read: “w,” the first adjustable setting.', 'A model parameter, currently 3. The distance is an input; w is something training can adjust.'],
      ['h = 2w', 'Read: “h equals two times w.”', 'h names the internal score. It is a calculation inside this toy model, rather than an observed journey quantity.'],
      ['ŷ = 4h', 'Read: “The prediction equals four times h.”', 'For now, the second setting stays fixed at 4.'],
      ['∂ŷ/∂w = 4 × 2 = 8', 'Read: “The partial derivative of the prediction with respect to w is eight.”', 'It describes the prediction’s rate of change as w changes, with the other independent inputs and parameters fixed. The ∂ symbol is used for a partial derivative.']
    ]
  },
  {
    name: 'Working backwards',
    title: 'A small change, all the way back.',
    story: [
      'The team returns to the original settings. The model predicts <strong>24 minutes</strong>, the observed time is <strong>20 minutes</strong>, and the loss is <strong>8</strong>.',
      'You know that raising the first setting raises the prediction. But the team needs more than a direction: it needs to know how sensitive the loss is to that setting right now.',
      'There are three links to account for: how the prediction affects the loss, how the internal score affects the prediction, and how the first setting affects the internal score.',
      'Instead of starting over for every parameter, you work backwards from the loss, passing that sensitivity through each calculation.'
    ],
    closing: 'Can we connect those three local effects into one answer?',
    question: 'At the current settings, would a sufficiently small decrease in the first setting raise or lower the loss?',
    context: 'The prediction is too high. Lowering the first setting lowers the internal score and then the prediction, moving it toward 20 minutes.',
    choices: [
      ['It would lower the loss.', 'Yes. A sufficiently small decrease moves the prediction toward the observed value. The sensitivity will tell us the local rate of that improvement.'],
      ['It would raise the loss.', 'At the current settings the prediction is too high. A small decrease in the first setting lowers the prediction toward 20, so the error score decreases.'],
      ['Any decrease, however large, must lower the loss.', 'Only a sufficiently small decrease is guaranteed here. A large change could move the prediction far below 20 and make the loss worse.']
    ],
    correct: 0,
    given: 'The loss changes locally at a rate of 4 per unit of prediction. The prediction changes at a rate of 4 per unit of internal score. The score changes at a rate of 2 per unit of the first setting.',
    find: 'The local rate at which loss changes when the first setting changes, while holding the trip distance and the second setting fixed.',
    rule: 'Multiply the local rates along the chain: 4 times 4 times 2.',
    worked: 'The result is 32. Near the current settings, a tiny increase in the first setting increases the loss at a rate of 32 per unit. A tiny decrease decreases it. This is a local rate, not the exact loss change for a whole-unit move.',
    why: 'Where did the first 4 come from? For half the squared error, the loss’s derivative with respect to the prediction equals prediction minus observation: 24 − 20 = 4. The other rates come from the two multiplication stages.',
    bridge: 'That backward propagation of derivatives is the core idea of backpropagation. An optimiser can then use those derivatives to choose parameter updates. They are separate jobs.',
    notation: [
      ['∂L/∂w', 'Read: “The partial derivative of loss with respect to w.”', 'The question in compact form: how sensitive is the loss to a small change in the first setting, with other independent inputs and parameters fixed?'],
      ['∂L/∂ŷ = ŷ − y = 4', 'Read: “The loss’s rate of change with the prediction equals prediction minus observation.”', 'For L = ½(ŷ − y)², the power rule gives ½ × 2 × (ŷ − y). The factors ½ and 2 cancel, leaving ŷ − y. At 24 and 20, that is 4.'],
      ['∂ŷ/∂h = 4; ∂h/∂w = 2', 'Read: “The prediction changes four per unit of score; the score changes two per unit of w.”', 'These follow from ŷ = 4h and h = 2w. Each multiplication passes a change along by its fixed multiplier.'],
      ['∂L/∂w = (∂L/∂ŷ)(∂ŷ/∂h)(∂h/∂w)', 'Read: “Multiply the rates along the path from w to the loss.”', 'This is the chain rule. Here it gives 4 × 4 × 2 = 32. In a network with several paths, contributions from those paths must also be added.']
    ]
  }
];
