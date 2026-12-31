// Each bite-sized deck ends with a prompt to answer aloud.
const palette=['#ded8ff','#c7efde','#ffe9a8','#ffd9dc','#cbe7ff','#ffdfc6'];
export const interviews=[];
function series(group,rows){
 for(const [id,title,mark,idea,caption,example,question,answer] of rows){
  interviews.push({id,title,group,mark,caption,answer,color:palette[interviews.length%palette.length],
   slides:[[title,idea],['Read the example',example],['Your turn',question]]});
 }
}

series('Statistics',[
 ['zscore','Z-score','z = (x − μ) / σ','A z-score tells you how many standard deviations a value sits above or below the mean. Zero is the mean.',
  '(90 − 70) ÷ 10 = 2','A score of 90 in a group with mean 70 and standard deviation 10 has a z-score of +2.',
  'Does a z-score of +2 always put you near the 98th percentile?','Only under suitable assumptions, such as a normal distribution. A z-score measures distance. The shape determines the percentile.'],
 ['kurtosis','Kurtosis','Fourth moment','Kurtosis measures how strongly extreme values contribute to a distribution. Large deviations carry extra weight because they are raised to the fourth power.',
  'Normal · 3 or 0?','A normal distribution has kurtosis 3. Excess kurtosis subtracts 3, so the same reference point becomes 0.',
  'Two datasets have the same variance. Can their kurtosis differ?','Yes. One can concentrate more of its variation in rare extremes. Check the tails and confirm which kurtosis convention the software reports.'],
 ['skew','Skewness','A longer tail','Skewness describes asymmetry. A long right tail usually means positive skew. A long left tail usually means negative skew.',
  '2, 3, 3, 4, 28','Most support tickets take a few minutes. One takes 28. The median is 3 minutes, while the mean rises to 8.',
  'Which summary would you report for a typical wait?','The median resists the long tail. I’d also show a high percentile so slow cases stay visible.'],
 ['spread','Standard deviation','Spread in context','Standard deviation measures spread around the mean in the original units. Variance is its square.',
  'A · 9, 10, 11','Compare A with B, where the times are 2, 10 and 18 minutes. Both average 10 minutes. B has more variable waits.',
  'What happens to standard deviation when you add five minutes to every wait?','It stays the same. The mean moves five minutes too, so the differences from the mean stay unchanged.'],
 ['iqr','Interquartile range','IQR = Q3 − Q1','The middle 50% of observations sit between the first and third quartiles. Their distance is the interquartile range.',
  '30 − 10 = 20','If Q1 is 10 and Q3 is 30, the upper boxplot fence is 30 + 1.5 × 20 = 60. A value of 65 gets flagged.',
  'Should you drop everything outside the fences?','No. Check whether the points are errors or genuine rare events. Removing them can hide the very behaviour you need to model.']
]);

series('ML charts',[
 ['elbow','Elbow plot','Inertia vs k','Read left to right as the number of clusters increases. Lower inertia means points sit closer to their cluster centres. Look for a bend where extra clusters buy little.',
  '100, 55, 25, 21, 18','Going from two to three clusters cuts inertia by 30. Going from three to four saves just 4. Three is a candidate worth checking.',
  'Why not choose the lowest inertia?','Inertia typically falls as you add clusters. Check separation, stability and whether the extra groups are useful.'],
 ['matrix','Confusion matrix','Actual vs predicted','Rows here show actual classes. Columns show predictions. The main diagonal counts correct calls. The other two cells are mistakes.',
  '8 hits · 2 misses','Of 10 actual positives, eight were found. Recall is 8/10. The model also raised four false alarms, so precision is 8/12.',
  'If missing fraud is costly, which cell do you inspect?','False negatives. Here that’s the two actual positives predicted negative. Lowering the threshold may catch more but also raise false alarms.'],
 ['calibration','Calibration plot','Predicted vs actual','The horizontal axis shows average predicted probability in a group. The vertical axis shows how often the event happened. Perfect calibration follows the diagonal.',
  '80% predicted · 60% actual','Among 100 shoppers given an 80% chance of buying, only 60 bought. The point falls below the diagonal. The model overestimated this group.',
  'Can a model rank shoppers well but give unreliable probabilities?','Yes. Ranking measures order. Calibration checks whether probabilities match observed rates.'],
 ['silhouette','Silhouette plot','From −1 to +1','Each bar represents a point. Values near +1 suggest a good cluster fit. Near zero means overlap. Negative values suggest another cluster may fit better.',
  'Watch for negatives','The short left-facing bar belongs to a point closer on average to another cluster than to its own. Inspect the point and how features were scaled.',
  'What can the average silhouette hide?','One poorly separated cluster can disappear inside a strong average. Compare the distributions and sizes of individual clusters.'],
 ['prcurve','Precision–recall','Precision vs recall','Read recall along the bottom and precision up the side. Each point reflects a decision threshold. The upper right combines finding positives with few false alarms.',
  'Recall 80% · precision 60%','Out of 15 real incidents, you catch 12. Of 20 alerts, 12 are real. That is 80% recall and 60% precision.',
  'Why use this chart for rare events?','It shows how many alerts are useful and how many positives you catch. The many easy true negatives never enter either ratio.'],
 ['roc','ROC curve','Hit rate vs false alarms','The vertical axis is the true positive rate. The horizontal axis is the false positive rate. A point near the top left catches most positives with few false alarms.',
  'FPR 10% · TPR 80%','At this threshold, 8 of 10 positives are caught. With 1,000 negatives, 100 false alarms still reach the queue.',
  'Does a high ROC AUC tell you the best threshold?','No. It summarises ranking across thresholds. Select a cutoff using validation data and the costs of each type of error.'],
 ['residuals','Residual plot','Actual − predicted','Plot prediction errors against fitted values. A random cloud around zero is reassuring. A curve suggests a missed pattern. A fan suggests changing spread.',
  '150 − 120 = +30','A positive residual means the prediction was too low. Here the errors also spread out as predicted sales rise.',
  'What would you check if the plot fans out?','Compare error spread across sales bands. A single error range may be too narrow for high-volume stores.']
]);

series('Tuning',[
 ['params','Parameters vs hyperparameters','Learned or chosen?','Parameters are learned during fitting. Hyperparameters control how the model learns or what shapes it can take.',
  'Depth 3 · split at $42','You set a tree’s maximum depth to three. During training it chooses a split at $42. The depth limit is a hyperparameter. The split is learned.',
  'Is learning rate a parameter or a hyperparameter?','Usually a hyperparameter. It controls the size of the updates used to learn the model’s weights.'],
 ['searchcv','Grid vs random search','Try configurations','Grid search tests every listed combination. Random search samples candidates from a search space until the trial budget runs out.',
  '4 × 5 × 3 = 60 fits','Four depths and five learning rates give 20 combinations. Three validation folds require 60 fits before any final refit.',
  'You can afford only ten configurations. What would you try?','Sample ten promising configurations, compare them on the same folds and inspect which regions look worth exploring.'],
 ['validation','Cross-validation','Rotate the holdout','Split training data into folds. Fit on some folds and score on the held-out fold. Rotate so each fold acts as validation once.',
  '0.80 · 0.84 · 0.82','The mean validation score is 0.82. Compare candidate settings here and keep the final test set separate.',
  'Would you randomly shuffle next-month sales forecasts?','Use time-ordered splits. Train on earlier dates and validate on later dates so future data cannot teach the model about the past.'],
 ['penalty','Regularisation','Control complexity','Regularisation adds a cost for complexity. In linear models, stronger penalties discourage large coefficients and can reduce overfitting.',
  'L1 vs L2','L1 can push some coefficients exactly to zero. L2 generally shrinks them without removing them. Feature scale matters for both.',
  'Training performance falls after regularisation. Is that bad?','Check validation performance. Accept a small training loss if the model generalises better to unseen examples.']
]);

series('ML models',[
 ['linear','Linear regression','Predict a number','A linear regression combines weighted inputs to estimate a numeric outcome. It gives you a simple baseline for forecasting demand.',
  '20 + 3 × 5 = 35','The fitted model adds three units of predicted sales for each extra display. With five displays it predicts 35 units.',
  'Does the coefficient prove displays cause more sales?','No. It describes an association under the fitted model. Other factors may affect both displays and sales.'],
 ['logit','Logistic regression','Estimate a probability','Binary logistic regression maps a weighted score into a probability between zero and one. A cutoff turns it into a decision.',
  '0.65 vs 0.70','A shopper has a predicted churn probability of 0.65. With a cutoff of 0.70 they stay off the call list. At 0.50 they go on it.',
  'What changes when you lower the cutoff?','More cases can be labelled positive. Recall cannot fall on the same examples, but false positives can increase.'],
 ['tree','Decision trees','Learn a set of splits','A decision tree splits rows using questions about features. At a leaf, it returns a class estimate or a number.',
  'Visits < 3?','A churn tree first splits by recent visits, then checks days since purchase. Each customer follows one path.',
  'Why limit tree depth?','Very deep trees can learn quirks of the training set. Tune depth or minimum leaf size using validation data.'],
 ['forest','Random forests','Many different trees','A random forest fits many trees with randomness in the data and the features considered. Combining their predictions can reduce variance.',
  '10, 14, 12 → 12','Three regression trees predict different wait times. Their average is 12 minutes. One unusual tree has less influence.',
  'Why use random subsets of features?','They encourage trees to differ. Averaging helps more when the trees make different errors.'],
 ['boost','Gradient boosting','Improve in stages','Boosting adds learners in sequence. Each stage aims to reduce the loss left by the current ensemble.',
  '100 + 0.1 × 20 = 102','A model predicts 100. The next tree suggests adding 20. A learning rate of 0.1 applies only 2 of that correction.',
  'How does it differ from a random forest?','Forest trees can train independently. Boosting builds each new learner using the current ensemble’s errors or gradients.'],
 ['kmeans','K-means','Find groups','Choose k centres. Assign each point to its nearest centre, then move each centre to the mean of its group. Repeat until the assignments settle or a limit is reached.',
  'Visits and spend','A customer segmentation model uses visits and dollars spent. Large dollar values may dominate distances unless you choose scales carefully.',
  'What shapes can K-means struggle with?','Curved groups or groups with very different spreads. A nearest-centre rule may cut across those shapes.']
]);

series('Tools',[
 ['databricks','Databricks','Build a data workflow','Teams use Databricks to prepare data, explore it in notebooks and train models. Jobs can schedule the steps and handle dependencies.',
  'Sales → features → model','A nightly job combines store sales, calculates rolling totals and runs a demand model. An analyst can inspect the output with SQL.',
  'When would you move a notebook into a job?','When it needs repeatable scheduled runs, task dependencies, failure handling and monitoring.'],
 ['jenkins','Jenkins','Automate delivery','Jenkins runs software delivery pipelines. A Jenkinsfile can describe how to build, test and deploy a project.',
  'Commit → test → deploy','A developer changes a feature calculation. Jenkins runs tests on the change and blocks deployment if a required test fails.',
  'How could Jenkins and Databricks work together?','Jenkins can test and deploy the job definition. Databricks can run the data processing and model training.'],
 ['dbt','dbt','Transform with SQL','Use dbt to turn raw warehouse tables into reusable models. References express dependencies and data tests check assumptions.',
  'Orders → daily sales','A daily sales model groups orders by store and date. A test checks that the final table has one row per store per day.',
  'Why use a reference instead of a hard-coded table name?','A reference lets dbt resolve the target relation and track dependencies between models.'],
 ['airflow','Apache Airflow','Coordinate tasks','Airflow schedules and monitors workflows. A directed acyclic graph, or DAG, describes tasks and the order they depend on each other.',
  'Load → test → refresh','Wait for a file, load it into the warehouse and run quality checks. Refresh the dashboard only after those checks pass.',
  'Where does a heavy SQL query run?','Airflow can submit and monitor the task while the warehouse executes the query.'],
 ['mlflow','MLflow','Track experiments','Use MLflow Tracking to record model runs, their settings, metrics and output files. This makes experiments easier to compare.',
  'Depth 3 vs depth 6','Log both runs with their validation scores, dataset version and code revision. Compare them before choosing a model.',
  'What else would you log besides accuracy?','Record the data split, class balance, relevant metrics and model artefact so the comparison is interpretable and repeatable.']
]);
